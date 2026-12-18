import { openDB } from "idb";
import { fresh, type Save } from "./game";

const db = openDB("oathbound", 1, {
  upgrade(database) {
    database.createObjectStore("game");
  },
});
const pendingKey = "oathbound.pending";
type RecordV1 = { data: Save; revision: number; writer?: string };
let revision = 0;
const writer = crypto.randomUUID();
let queue = Promise.resolve();

// A reload can interrupt IndexedDB between reading the revision and committing.
// Keep only uncommitted changes in this tab, including the last known revision.
async function commit(record: RecordV1, base: number) {
  const tx = (await db).transaction("game", "readwrite");
  const current: RecordV1 | undefined = await tx.store.get("profile");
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
  ) {
    throw Error("Another tab changed this save. Reload to continue.");
  }
  await tx.store.put(record, "profile");
  await tx.done;
  revision = record.revision;
  if (revision === nextRevision) sessionStorage.removeItem(pendingKey);
}
let nextRevision = 0;
export async function loadGame(): Promise<Save> {
  const pending = sessionStorage.getItem(pendingKey);
  if (pending) {
    const { record, base } = JSON.parse(pending);
    try {
      await commit(record, base);
    } catch (error) {
      if (!(error instanceof Error && error.message.startsWith("Another tab")))
        throw error;
    }
    sessionStorage.removeItem(pendingKey);
  }
  const record = await (await db).get("game", "profile");
  if (!record) return fresh();
  if (record.data.version !== 1) throw Error("Unknown save version");
  revision = nextRevision = record.revision;
  return record.data;
}
export function persist(data: Save) {
  const record = { data, revision: ++nextRevision, writer };
  try {
    sessionStorage.setItem(
      pendingKey,
      JSON.stringify({ record, base: revision }),
    );
  } catch {
    /* IndexedDB can still save when session storage is full. */
  }
  queue = queue.then(() => commit(record, record.revision - 1));
  return queue;
}
