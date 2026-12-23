// The art worker owns downloaded bytes. Limit the much larger decoded copies
// kept between scenes. Clones still reference their own geometry and textures,
// so eviction must only drop references, never dispose a live renderer's data.
export function knightCache<Model, Sheet>(capacity: number) {
  type Entry = { users: number; model?: Model; paths: Set<string> };
  const entries = new Map<number, Entry>();
  const sheets = new Map<string, Promise<Sheet>>();
  let sweep: ReturnType<typeof setTimeout> | undefined;
  let idle: ReturnType<typeof setTimeout> | undefined;

  function trim(limit: number) {
    for (const [id, entry] of entries) {
      if (!entry.users && (entries.size > limit || entry.model === undefined))
        entries.delete(id);
    }
    const needed = new Set<string>();
    for (const entry of entries.values())
      for (const path of entry.paths) needed.add(path);
    for (const path of sheets.keys())
      if (!needed.has(path)) sheets.delete(path);
  }

  function retain(ids: number[]) {
    clearTimeout(idle);
    const held = new Set<Entry>();
    for (const id of ids) {
      let entry = entries.get(id);
      if (entry) entries.delete(id);
      else entry = { users: 0, paths: new Set() };
      // Order by request. A late download from a closed page stays old.
      entries.set(id, entry);
      if (!held.has(entry)) entry.users++;
      held.add(entry);
    }
    return () => {
      if (!held.size) return;
      for (const entry of held) entry.users--;
      held.clear();
      // Let the waiting caller assemble its clones in this task. A group
      // waiting on other assets holds a separate reservation until ready.
      sweep ??= setTimeout(() => {
        sweep = undefined;
        trim(capacity);
        if (![...entries.values()].some((entry) => entry.users)) {
          clearTimeout(idle);
          idle = setTimeout(() => trim(2), 3000);
        }
      }, 0);
    };
  }

  function sheet(id: number, path: string, load: () => Promise<Sheet>) {
    entries.get(id)!.paths.add(path);
    const existing = sheets.get(path);
    if (existing) return existing;
    const pending = load().catch((error) => {
      if (sheets.get(path) === pending) sheets.delete(path);
      throw error;
    });
    sheets.set(path, pending);
    return pending;
  }
  return {
    retain,
    sheet,
    get: (id: number) => entries.get(id)?.model,
    set: (id: number, model: Model) => {
      entries.get(id)!.model = model;
    },
  };
}
