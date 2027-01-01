import type { Database } from 'bun:sqlite'
import { inflateSync } from 'node:zlib'
import { perSnapshot } from './personalSearch'

type Query = {
  text: string
  exact?: string
  points?: string[]
  source?: string
  byLanguage?: boolean
  sourceOrder?: boolean
  countsOnly?: boolean
  includeMapNotes?: boolean
  offset?: number
  pageSize?: number
  exportAll?: boolean
}
type Archive = {
  id: string
  point: string
  source: string
  count: number
  first: number
  last: number
}
type Summary = {
  counts: { point: string; count: number }[]
  mapNotes: Record<string, string>
  total: number
}
type Match = {
  key: string
  ids: Uint32Array
  summary?: Summary
  notes?: Summary
}

const stateFor = perSnapshot((db) => {
  if (
    !db
      .query(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='personal_word_index'",
      )
      .get() ||
    !db.query('SELECT 1 FROM personal_word_index WHERE version=1').get()
  )
    return null
  const directory = db
    .query<Archive, []>(
      `SELECT id,point,source,count,
        (SELECT min(rowid) FROM words WHERE archive=a.id) AS first,
        (SELECT max(rowid) FROM words WHERE archive=a.id) AS last
      FROM archives a ORDER BY point`,
    )
    .all()
  return { directory, recent: [] as Match[] }
})

// Take the rarest code point in any search term. Exact substring checks
// remain authoritative, including for IPA, joined fields and multiple terms.
function candidates(db: Database, terms: string[]) {
  const letters = [...new Set(terms.flatMap((term) => [...term]))]
  const rows = db
    .query<
      { ch: string; n: number },
      [string]
    >('SELECT ch,n FROM personal_postings WHERE ch IN (SELECT value FROM json_each(?)) ORDER BY n')
    .all(JSON.stringify(letters))
  if (rows.length !== letters.length) return []
  const { ch, n } = rows[0]
  const row = db
    .query<
      { ids: Uint8Array },
      [string]
    >('SELECT ids FROM personal_postings WHERE ch=?')
    .get(ch)!
  const data = inflateSync(row.ids, { maxOutputLength: n * 4 })
  if (data.length !== n * 4) throw Error('词表检索索引校验失败')
  const ids = new Uint32Array(data.buffer, data.byteOffset, n)
  for (let i = 1; i < n; i++) ids[i] += ids[i - 1]
  return Array.from(ids)
}

// A point's words normally form one uninterrupted rowid interval. When that
// is provable from count + endpoints, a one-character map can count directly
// from its sorted posting list without reading, sorting or grouping word rows.
function countsInRanges(ids: number[], archives: Archive[]): Summary {
  function before(bound: number) {
    let low = 0
    let high = ids.length
    while (low < high) {
      const i = Math.floor((low + high) / 2)
      if (ids[i] < bound) low = i + 1
      else high = i
    }
    return low
  }
  const counts = []
  let total = 0
  for (const { point, first, last } of archives) {
    const count = before(last + 1) - before(first)
    if (count) counts.push({ point, count })
    total += count
  }
  return { counts, mapNotes: {}, total }
}

function findRows(db: Database, terms: string[], q: Query, scope?: string[]) {
  if (
    !terms.length &&
    q.exact === undefined &&
    q.sourceOrder &&
    scope?.length === 1
  ) {
    const ids = db
      .query<
        { rowid: number },
        [string]
      >('SELECT rowid FROM words WHERE archive=? ORDER BY rowid')
      .values(scope[0])
    return Uint32Array.from(ids, (row) => row[0])
  }
  const conditions: string[] = []
  const args: string[] = []
  if (q.exact !== undefined) {
    conditions.push('w.head=?')
    args.push(q.exact)
  } else if (terms.length) {
    const ids = candidates(db, terms)
    if (!ids.length) return new Uint32Array()
    conditions.push('w.rowid IN (SELECT value FROM json_each(?))')
    args.push(JSON.stringify(ids))
  }
  // For a single scalar, inclusion in its posting list is already exact.
  const checked =
    q.exact === undefined && terms.length === 1 && [...terms[0]].length === 1
  for (const term of checked ? [] : terms) {
    conditions.push('instr(w.searchable, ?) > 0')
    args.push(term)
  }
  if (scope) {
    conditions.push('w.archive IN (SELECT value FROM json_each(?))')
    args.push(JSON.stringify(scope))
  }
  const order = q.sourceOrder
    ? 'w.rowid'
    : q.byLanguage
      ? 'a.point,w.head,w.rowid'
      : 'w.head,a.point,w.rowid'
  const sql = `SELECT w.rowid FROM words w JOIN archives a ON a.id=w.archive
    ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''} ORDER BY ${order}`
  return Uint32Array.from(
    db.query<{ rowid: number }, string[]>(sql).values(...args),
    (row) => row[0],
  )
}

const fromRows = `FROM json_each(?) j
  CROSS JOIN words w ON w.rowid=j.value
  CROSS JOIN archives a ON a.id=w.archive`

function summarize(db: Database, match: Match, notes: boolean): Summary {
  const key = notes ? 'notes' : 'summary'
  if (match[key]) return match[key]
  if (match.notes && !notes) return { ...match.notes, mapNotes: {} }
  const sql = notes
    ? `
    SELECT point, sum(matches) AS count,
      group_concat(CASE WHEN trim(note) <> '' THEN head || '  ' || note END, char(10)) AS notes
    FROM (
      SELECT a.point AS point, w.head AS head, w.note AS note, count(*) AS matches
       ${fromRows} GROUP BY a.point, w.head, w.note ORDER BY a.point, w.head, min(w.rowid)
    ) GROUP BY point ORDER BY point`
    : `SELECT a.point AS point,count(*) AS count ${fromRows} GROUP BY a.point ORDER BY a.point`
  const rows = db
    .query<{ point: string; count: number; notes?: string }, [string]>(sql)
    .all(JSON.stringify(Array.from(match.ids)))
  const result = {
    counts: rows.map(({ point, count }) => ({ point, count })),
    mapNotes: Object.fromEntries(
      rows.filter((row) => row.notes).map((row) => [row.point, row.notes!]),
    ),
    total: match.ids.length,
  }
  if (rows.reduce((size, row) => size + (row.notes?.length || 0), 0) < 500_000)
    match[key] = result
  return result
}

// Only personal copies certified at import time use this path. One distinct
// archive per point, no duplicate projected words. Older or merged archives
// keep the regular DISTINCT / GROUP BY implementation.
export function searchIndexedWords(
  db: Database,
  q: Query,
  terms: string[],
  allowAtlas: boolean,
) {
  const state = stateFor(db)
  if (!state) return null
  const points = q.points && new Set(q.points)
  const directory = state.directory.filter(
    (row) =>
      (allowAtlas || row.source !== '方音圖鑑') &&
      (!q.source || q.source === row.source) &&
      (!points || points.has(row.point)),
  )
  if (!directory.length)
    return q.countsOnly
      ? { counts: [], total: 0, mapNotes: {} }
      : { entries: [], nextCursor: null }
  if (q.countsOnly && !terms.length && q.exact === undefined) {
    const counts = directory
      .filter((row) => row.count > 0)
      .map(({ point, count }) => ({ point, count }))
    return {
      counts,
      total: counts.reduce((n, row) => n + row.count, 0),
      mapNotes: {},
    }
  }
  if (
    q.countsOnly &&
    !q.includeMapNotes &&
    q.exact === undefined &&
    terms.length === 1 &&
    [...terms[0]].length === 1 &&
    directory.every((row) => row.last - row.first + 1 === row.count)
  ) {
    return countsInRanges(candidates(db, terms), directory)
  }
  const scope =
    directory.length === state.directory.length
      ? undefined
      : directory.map((row) => row.id)
  const key = JSON.stringify([
    terms,
    q.exact,
    scope,
    !!q.byLanguage,
    !!q.sourceOrder,
  ])
  const idx = state.recent.findIndex((match) => match.key === key)
  const match: Match =
    idx === -1
      ? { key, ids: findRows(db, terms, q, scope) }
      : state.recent.splice(idx, 1)[0]
  // Keep at most two sets of integer rowids. Rows themselves stay in SQLite.
  if (match.ids.byteLength <= 4 * 1024 * 1024) {
    state.recent.unshift(match)
    if (state.recent.length > 2) state.recent.pop()
  }
  if (q.countsOnly) return summarize(db, match, !!q.includeMapNotes)
  const offset = q.offset ?? 0
  const end = offset + (q.exportAll ? 200000 : (q.pageSize ?? 50))
  const entries = db
    .query(
      `SELECT a.point, w.head, w.ipa, w.note, w.spelling, a.source AS sources ${fromRows} ORDER BY j.key`,
    )
    .all(JSON.stringify(Array.from(match.ids.subarray(offset, end))))
  return { entries, nextCursor: match.ids.length > end ? end : null }
}
