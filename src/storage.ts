import { openDB } from "idb";
import { expandSave, fresh, type Save } from "./game";

const db = openDB("oathbound", 1, {
  upgrade(database) {
    database.createObjectStore("game");
  },
});
const pendingKey = "oathbound.pending";
const activeKey = "active";
const original = "profile";
type RecordV1 = {
  data: Save;
  revision: number;
  writer?: string;
  name?: string;
  savedAt?: number;
  manual?: boolean;
};
export type Slot = {
  key: string;
  name: string;
  savedAt: number;
  manual: boolean;
  data: Save;
};
let revision = 0,
  nextRevision = 0;
let slot = original,
  name = "First campaign";
const writer = crypto.randomUUID();
let queue = Promise.resolve();

// A reload can interrupt IndexedDB between reading the revision and committing.
// Old recovery records belong to the original profile.
async function commit(key: string, record: RecordV1, base: number) {
  const tx = (await db).transaction("game", "readwrite");
  const current: RecordV1 | undefined = await tx.store.get(key);
  if (current?.manual) throw Error("Checkpoints are read-only.");
  if (
    current &&
    current.writer === record.writer &&
    current.revision === record.revision
  )
    return;
  if (
    (current?.revision ?? 0) !== base &&
    !(
      current &&
      current.writer === record.writer &&
      current.revision < record.revision
    )
  )
    throw Error("Another tab changed this save. Reload to continue.");
  await tx.store.put(record, key);
  await tx.done;
  if (key === slot) {
    revision = record.revision;
    if (revision === nextRevision) sessionStorage.removeItem(pendingKey);
  }
}
export async function recover() {
  const pending = sessionStorage.getItem(pendingKey);
  if (!pending) return;
  const { record, base, key = original } = JSON.parse(pending);
  try {
    await commit(key, record, base);
  } catch (error) {
    if (!(error instanceof Error && error.message.startsWith("Another tab")))
      throw error;
  }
  sessionStorage.removeItem(pendingKey);
}
export async function library() {
  await queue;
  const tx = (await db).transaction("game");
  const [keys, records] = await Promise.all([
    tx.store.getAllKeys(),
    tx.store.getAll(),
  ]);
  const active = records[keys.indexOf(activeKey)] ?? original;
  const saves: Slot[] = [];
  keys.forEach((key, i) => {
    if (
      typeof key !== "string" ||
      (key !== original && !key.startsWith("slot:"))
    )
      return;
    const record: RecordV1 = records[i];
    if (record.data.version !== 1) throw Error("Unknown save version");
    saves.push({
      key,
      name: record.name ?? "First campaign",
      data: record.data,
      savedAt: record.savedAt ?? 0,
      manual: !!record.manual,
    });
  });
  saves.sort((a, b) => b.savedAt - a.savedAt);
  return {
    saves,
    current:
      saves.find((s) => s.key === active) ?? saves.find((s) => !s.manual),
  };
}
export async function enter(key?: string) {
  await queue;
  const tx = (await db).transaction("game", "readwrite");
  const previous: RecordV1 | undefined = key
    ? await tx.store.get(key)
    : undefined;
  if (key && previous?.data.version !== 1)
    throw Error("This save is unavailable.");
  const create = !previous || previous.manual;
  const target = create ? "slot:" + crypto.randomUUID() : key!;
  const next: RecordV1 = create
    ? {
        data: previous?.data ?? fresh(),
        revision: 1,
        writer,
        name:
          previous?.name ??
          "Campaign " +
            ((await tx.store.getAll()).filter(
              (record) => record.data && !record.manual,
            ).length +
              1),
        savedAt: Date.now(),
      }
    : previous;
  if (create) await tx.store.add(next, target);
  await tx.store.put(target, activeKey);
  await tx.done;
  slot = target;
  name = next.name ?? "First campaign";
  revision = nextRevision = next.revision;
  return expandSave(next.data);
}
export async function checkpoint(data: Save, label: string) {
  await queue;
  const record: RecordV1 = {
    data,
    revision: 1,
    name: label.trim() || name,
    savedAt: Date.now(),
    manual: true,
  };
  await (await db).add("game", record, "slot:" + crypto.randomUUID());
}
// A refresh must wait for the last queued IndexedDB transaction to commit.
export function pendingSaves() {
  return queue;
}
export function persist(data: Save) {
  const key = slot;
  const record = {
    data,
    revision: ++nextRevision,
    writer,
    name,
    savedAt: Date.now(),
  };
  try {
    sessionStorage.setItem(
      pendingKey,
      JSON.stringify({ key, record, base: revision }),
    );
  } catch {
    /* IndexedDB can still save when session storage is full. */
  }
  queue = queue.then(() => commit(key, record, record.revision - 1));
  return queue;
}

// Kingdoms uses a separate key and revision. Leave Adventure slots and checkpoints alone.
type Chronicle = import("./kingdom/world").Chronicle;
const kingdomsKey = "kingdoms-v2";
const pendingKingdoms = "oathbound.kingdoms.v2.pending";
type KingdomRecord = { data: Chronicle; revision: number; writer?: string };
let kingdomRevision = 0,
  committedKingdom = 0;

function readJournal(): { base: number; record: KingdomRecord } | undefined {
  try {
    const raw = sessionStorage.getItem(pendingKingdoms);
    if (!raw) return;
    const pending = JSON.parse(raw);
    if (
      Number.isSafeInteger(pending?.base) &&
      pending.base >= 0 &&
      pending.record?.data?.version === 1 &&
      pending.record.data.games &&
      typeof pending.record.writer === "string" &&
      Number.isSafeInteger(pending.record.revision) &&
      pending.record.revision > pending.base
    )
      return pending;
  } catch {
    /* IndexedDB is still usable when session storage is disabled. */
  }
}
function clearJournal() {
  try {
    sessionStorage.removeItem(pendingKingdoms);
  } catch {
    /* Session storage is optional. */
  }
}
export async function readKingdoms(): Promise<Chronicle | undefined> {
  await queue;
  const journal = readJournal();
  const tx = (await db).transaction("game", "readwrite");
  let stored: KingdomRecord | undefined = await tx.store.get(kingdomsKey);
  if (stored && stored.data?.version !== 1)
    throw Error("Unknown kingdom save version.");
  if (journal) {
    const { base, record } = journal;
    const current = stored?.revision ?? 0;
    // A refresh may interrupt any of this tab's queued writes. A competing
    // writer always wins if it has committed since our last confirmed revision.
    if (
      current >= base &&
      current < record.revision &&
      (current === base || stored?.writer === record.writer)
    ) {
      await tx.store.put(record, kingdomsKey);
      stored = record;
    }
  }
  await tx.done;
  if (journal) clearJournal();
  kingdomRevision = committedKingdom = stored?.revision ?? 0;
  return stored?.data;
}
export function writeKingdoms(data: Chronicle) {
  const base = kingdomRevision++;
  const record = { data, revision: base + 1, writer };
  try {
    sessionStorage.setItem(
      pendingKingdoms,
      JSON.stringify({ record, base: committedKingdom }),
    );
  } catch {
    clearJournal();
  }
  queue = queue.then(async () => {
    const tx = (await db).transaction("game", "readwrite");
    const previous = await tx.store.get(kingdomsKey);
    if ((previous?.revision ?? 0) !== base)
      throw Error(
        "Another tab changed these kingdoms. Reload before continuing.",
      );
    await tx.store.put(record, kingdomsKey);
    await tx.done;
    committedKingdom = record.revision;
    if (committedKingdom === kingdomRevision) clearJournal();
  });
  return queue;
}
