import { Database } from 'bun:sqlite'
import { personalSearch } from '../services/personalSearch'
import { searchIndexedWords } from '../services/personalWords'
import { Elysia, t } from 'elysia'
import { localDatabase } from '../database/local'
import traditionalToSimplified from 'tongwen-dict/dist/t2s-char.json'

const simplified: Record<string, string> = traditionalToSimplified
// Apply the archive policy before merging entries from overlapping language points.
const visibleArchives =
  process.env.SHOW_ATLAS_WORDS === 'true'
    ? 'archives'
    : "(SELECT * FROM archives WHERE source <> '方音圖鑑')"
let db: Database
function localWords() {
  if (!db)
    db = new Database(localDatabase('wordlists.sqlite'), { readonly: true })
  return db
}

const wordQuery = t.Object({
  text: t.String({ maxLength: 500 }),
  points: t.Optional(t.Array(t.String())),
  exact: t.Optional(t.String({ maxLength: 1024 })),
  countsOnly: t.Optional(t.Boolean()),
  includeMapNotes: t.Optional(t.Boolean()),
  exportAll: t.Optional(t.Boolean()),
  byLanguage: t.Optional(t.Boolean()),
  sourceOrder: t.Optional(t.Boolean()),
  source: t.Optional(t.Literal('MCPDict')),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
})

// Keep the all-words map cheap without trusting raw archive counts. Even a
// single source can contain duplicate rows. The cache stores one number per
// visible point, invalidated by external as well as same-connection changes.
const overviewCache = new WeakMap<
  Database,
  {
    version: number
    changes: number
    counts: Map<string, number>
  }
>()

function overviewCounts(database: Database, points?: string[]) {
  const { version, changes } = database
    .query<
      { version: number; changes: number },
      []
    >('SELECT data_version AS version, total_changes() AS changes FROM pragma_data_version')
    .get()!
  let cache = overviewCache.get(database)
  if (!cache || cache.version !== version || cache.changes !== changes) {
    cache = { version, changes, counts: new Map() }
    overviewCache.set(database, cache)
  }
  const scope = points && new Set(points)
  const directory = database
    .query<
      { point: string },
      []
    >(`SELECT DISTINCT point FROM ${visibleArchives} ORDER BY point`)
    .all()
  // Use the word_archive index and a separate DISTINCT set per point so
  // SQLite needn't sort the complete set of multilingual notes at once.
  const countPoint = database.query<{ n: number }, [string]>(`
    SELECT count(*) AS n FROM (
      SELECT DISTINCT w.head,w.ipa,w.note,w.spelling
      FROM ${visibleArchives} a CROSS JOIN words w ON w.archive=a.id
      WHERE a.point=?
    )
  `)
  const counts = []
  let total = 0
  for (const { point } of directory) {
    if (scope && !scope.has(point)) continue
    let count = cache.counts.get(point)
    if (count === undefined) {
      count = countPoint.get(point)!.n
      cache.counts.set(point, count)
    }
    if (count) counts.push({ point, count })
    total += count
  }
  return { counts, total, mapNotes: {} }
}

export function searchWords(database: Database, body: typeof wordQuery.static) {
  const terms = body.text.trim().split(/\s+/).filter(Boolean)
  const args = terms.map((term) =>
    Array.from(term, (c) => simplified[c] ?? c)
      .join('')
      .toLowerCase(),
  )
  if (personalSearch) {
    const indexed = searchIndexedWords(
      database,
      body,
      args,
      visibleArchives === 'archives',
    )
    if (indexed) return indexed
  }
  if (
    body.countsOnly &&
    !terms.length &&
    body.exact === undefined &&
    !body.source
  ) {
    return overviewCounts(database, body.points)
  }
  const clauses = terms.map(() => 'instr(w.searchable, ?) > 0')
  // A map opened from a result further restricts the submitted query.
  if (body.exact !== undefined) {
    clauses.push('w.head = ?')
    args.push(body.exact)
  }
  if (body.points) {
    clauses.push('a.point IN (SELECT value FROM json_each(?))')
    args.push(JSON.stringify(body.points))
  }
  if (body.source) {
    clauses.push('a.source = ?')
    args.push(body.source)
  }
  // The first source row is the stable order for entries with identical heads.
  const grouped = `
    SELECT a.point, w.head, w.ipa, w.note, w.spelling, group_concat(DISTINCT a.source) AS sources, min(w.rowid) AS position
    FROM ${visibleArchives} a CROSS JOIN words w ON a.id=w.archive
    ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''}
    GROUP BY a.point, w.head, w.ipa, w.note, w.spelling
  `
  if (body.countsOnly) {
    // Never fetch the entire dictionary's annotations for the initial overview.
    const annotate =
      body.includeMapNotes && (terms.length || body.exact !== undefined)
    const sql = annotate
      ? `
      SELECT point, sum(matches) AS count,
        group_concat(CASE WHEN trim(note) <> '' THEN head || '  ' || note END, char(10)) AS notes
      FROM (
        SELECT point, head, note, count(*) AS matches
        FROM (${grouped}) GROUP BY point, head, note ORDER BY point, head, min(position)
      ) GROUP BY point ORDER BY point
    `
      : `SELECT point, COUNT(*) AS count FROM (${grouped}) GROUP BY point ORDER BY point`
    const rows = database
      .query<{ point: string; count: number; notes?: string }, string[]>(sql)
      .all(...args)
    const counts = rows.map(({ point, count }) => ({ point, count }))
    const mapNotes = Object.fromEntries(
      rows.filter((row) => row.notes).map((row) => [row.point, row.notes]),
    )
    return {
      counts,
      mapNotes,
      total: rows.reduce((sum, row) => sum + row.count, 0),
    }
  }
  const order = body.sourceOrder
    ? 'position'
    : body.byLanguage
      ? 'point, head, position'
      : 'head, point, position'
  const offset = body.offset ?? 0
  const limit = body.exportAll ? 200000 : (body.pageSize ?? 50)
  const rows = database
    .query(
      `
    SELECT point, head, ipa, note, spelling, sources FROM (${grouped})
    ORDER BY ${order} LIMIT ? OFFSET ?
  `,
    )
    .all(...args, limit + 1, offset)
  return {
    entries: rows.slice(0, limit),
    nextCursor: rows.length > limit ? offset + limit : null,
  }
}

export const wordRoutes = new Elysia({ prefix: '/words' })
  .get('/tables', () =>
    localWords()
      .query<
        { point: string; source: string; count: number; metadata: string },
        []
      >(
        `
    SELECT point, source, count, metadata FROM ${visibleArchives} ORDER BY point, source
  `,
      )
      .all()
      .map((row) => ({ ...row, metadata: JSON.parse(row.metadata) })),
  )
  .post('/search', ({ body }) => searchWords(localWords(), body), {
    body: wordQuery,
  })
