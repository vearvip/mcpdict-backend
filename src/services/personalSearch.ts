import type { Database } from 'bun:sqlite'

// Enabled for R11f web queries. Keep caches tied to an open database and invalidate on writes
// from either this connection or another one.
export let personalSearch = false
export function enablePersonalSearch() {
  personalSearch = true
}

export function perSnapshot<T>(create: (db: Database) => T) {
  const saved = new WeakMap<
    Database,
    { version: number; changes: number; value: T }
  >()
  return (db: Database) => {
    const { version, changes } = db
      .query<
        { version: number; changes: number },
        []
      >('SELECT data_version AS version,total_changes() AS changes FROM pragma_data_version')
      .get()!
    const hit = saved.get(db)
    if (hit && hit.version === version && hit.changes === changes)
      return hit.value
    const value = create(db)
    if (!db.inTransaction) saved.set(db, { version, changes, value })
    return value
  }
}
