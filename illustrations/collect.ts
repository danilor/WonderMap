/** What an art file may export by default: one definition, a list of them, or nothing (a helper file). */
export type Exports<T> = T | readonly T[] | undefined;

/** Flattens the default exports of a folder's files (in path order) and refuses two definitions with the same id. */
export function collect<T extends { id: string }>(modules: Record<string, Exports<T>>, kind: string): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (const path of Object.keys(modules).sort()) {
    const exported = modules[path];
    if (exported === undefined) continue; // helper file without a default export
    const defs = (Array.isArray(exported) ? exported : [exported]) as T[];
    for (const def of defs) {
      if (seen.has(def.id)) throw new Error(`Duplicate ${kind} id "${def.id}" (found again in ${path})`);
      seen.add(def.id);
      out.push(def);
    }
  }
  return out;
}
