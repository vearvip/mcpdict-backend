import type { Database } from 'bun:sqlite'
import { perSnapshot } from './personalSearch'

type PostingList = {
  key: string
  byLabel: Map<string, number[]>
  labels: string[]
  hits: string[]
}
const current = perSnapshot(() => ({ list: null as PostingList | null }))

// Keep at most one result's rowids, not the full text. A 字組 may put a
// single row on several pages or name two labels on the same page.
export function characterPage(
  db: Database,
  sql: string,
  args: string[],
  range: string | undefined,
  allowed: () => Set<string> | null,
  after: number,
  mapLabel?: string,
  includeLabels = false,
) {
  const pageSize = 100
  const state = current(db)
  const key = JSON.stringify([sql, args, range])
  let list = state.list
  if (!list || list.key !== key) {
    const valid = allowed()
    const hits = new Set<string>()
    const byLabel = new Map<string, number[]>()
    const untracked: number[] = []
    let target = mapLabel
    const page = new Set<string>()
    const pageRows: number[] = []
    let postings = 0
    const rows = db.query<
      { id: number; labels: string; language: string },
      string[]
    >(sql)
    for (const row of rows.iterate(...args)) {
      let belongs = false
      let hit = false
      const labels = row.labels.includes(' ')
        ? row.labels.split(' ')
        : [row.labels]
      for (const label of labels) {
        if (!label || (valid && !label.startsWith('□') && !valid.has(label)))
          continue
        hit = true
        ++postings
        let ids = byLabel.get(label)
        if (!ids) {
          ids = postings <= 250000 && byLabel.size < 40000 ? [] : untracked
          byLabel.set(label, ids)
          if (byLabel.size > after && page.size < pageSize) {
            page.add(label)
            if (target === '') target = label
          }
        }
        if (target !== undefined ? label === target : page.has(label))
          belongs = true
        if (postings <= 250000 && ids !== untracked) ids.push(row.id)
      }
      if (hit) hits.add(row.language)
      if (belongs) pageRows.push(row.id)
    }
    list = { key, byLabel, labels: [...byLabel.keys()], hits: [...hits] }
    // Very broad queries still produce complete pages without retaining
    // millions of rowids for later use.
    if (postings <= 250000 && byLabel.size <= 40000) state.list = list
    return result(db, list, after, pageSize, mapLabel, pageRows, includeLabels)
  }
  const wanted =
    mapLabel === undefined
      ? list.labels.slice(after, after + pageSize)
      : [mapLabel || list.labels[after]]
  const ids = new Set<number>()
  for (const label of wanted)
    for (const id of list.byLabel.get(label) || []) ids.add(id)
  return result(db, list, after, pageSize, mapLabel, [...ids], includeLabels)
}

function result(
  db: Database,
  list: PostingList,
  after: number,
  pageSize: number,
  mapLabel: string | undefined,
  ids: number[],
  includeLabels: boolean,
) {
  const data = db
    .query(
      'SELECT rowid AS cursor, * FROM langs WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid',
    )
    .all(JSON.stringify(ids))
  return {
    data,
    hits: list.hits,
    // On the last server page the client appends only labels absent from
    // all earlier pages. Map queries already return every label.
    ...(includeLabels &&
    mapLabel === undefined &&
    list.labels.length <= after + pageSize
      ? { serverLabels: list.labels }
      : {}),
    variants:
      mapLabel === undefined
        ? list.labels.slice(after, after + pageSize)
        : list.labels,
    nextCursor:
      mapLabel === undefined && list.labels.length > after + pageSize
        ? after + pageSize
        : null,
  }
}

// A result is often opened immediately on the map. Retain only the most
// recent modest query, never all readings requested by a long text.
type Readings = Record<string, string>[]
const lastReadings = perSnapshot(() => ({ match: '', rows: [] as Readings }))
export function characterRows(db: Database, match: string) {
  const cached = lastReadings(db)
  if (cached.match === match) return cached.rows
  const rows = db
    .query('SELECT * FROM langs WHERE langs MATCH ?')
    .all(match) as Readings
  if (
    rows.length <= 6000 &&
    rows.reduce(
      (n, r) => n + (r.註釋?.length || 0) + (r.讀音?.length || 0),
      0,
    ) < 300000
  ) {
    cached.match = match
    cached.rows = rows
  }
  return rows
}

// Maps consume every matching row, unlike dictionary pages which must keep
// each headword together. Walk the FTS index once in bounded rowid batches.
// A row containing many headwords is transmitted only once.
export function pronunciationBatch(
  db: Database,
  match: string,
  restrict: string,
  args: string[],
  after: number,
  allowed: Set<string> | null,
) {
  const limit = 2048
  const source = db.query<{cursor:number; 字組:string; 語言:string; 讀音:string; 註釋:string}, (string | number)[]>(
    'SELECT rowid AS cursor, 字組, 語言, 讀音, 註釋 FROM langs ' +
    'WHERE langs MATCH ?' + restrict + ' AND rowid > ? ORDER BY rowid LIMIT ?',
  ).all(match, ...args, after, limit+1)
  const extra = source.length > limit
  if (extra) source.pop()
  const nextCursor = extra ? source.at(-1)!.cursor : null
  const variants = new Set<string>()
  const hits = new Set<string>()
  const data = source.filter(row => {
    let any = false
    for (const c of row.字組.split(/\s+/u)) {
      if (!c || (allowed && !c.startsWith('□') && !allowed.has(c))) continue
      variants.add(c)
      any = true
    }
    if (any) hits.add(row.語言)
    return any
  })
  return {data, hits:[...hits], variants:[...variants], nextCursor, mapBatch:true}
}

// FTS finds candidates only. In particular, "甲" also matches "甲-乙",
// and some valid table names do not have any searchable tokens.
export function tableReadings(db: Database, points?: string[], chars?: string, withIds=false) {
  const quote = (s:string) => '"' + s.replaceAll('"','""') + '"'
  const filters: string[] = []
  const where: string[] = []
  const args: string[] = []
  if (chars) {
    const letters = [...new Set(chars.match(/[\p{Script=Han}\p{Co}〇□]/gu))]
    if (!letters.length) return []
    return exactReadings(db,letters,points).map(r=>({
      ...(withIds?{sourceId:r.cursor}:{}),characters:r.字組,language:r.語言,reading:r.讀音,note:r.註釋
    }))
  }
  if (!chars && !points?.length) throw Error('请选择语言点')
  if (points?.length) {
    if (points.every(p => /[\p{L}\p{N}]/u.test(p)))
      filters.push('語言 : (' + points.map(quote).join(' OR ') + ')')
    if (points.length === 1) {
      where.push('語言 = ?')
      args.push(points[0])
    } else {
      where.push('語言 IN (SELECT value FROM json_each(?))')
      args.push(JSON.stringify(points))
    }
  }
  if (filters.length) {
    where.push('langs MATCH ?')
    args.push(filters.join(' AND '))
  }
  return db.query(
    'SELECT '+(withIds?'rowid AS sourceId, ':'')+'字組 AS characters, 語言 AS language, 讀音 AS reading, 註釋 AS note '+
    'FROM langs WHERE '+where.join(' AND ')+' ORDER BY rowid',
  ).all(...args)
}

// Use small FTS disjunctions. A row with several requested labels can
// occur in multiple batches but distinct physical duplicates must survive.
export function exactReadings(db: Database, input: string[], points?: string[]) {
  const chars = new Set(input.filter(c=>c && !/[\s\0]/u.test(c)))
  const letters = Array.from(chars)
  const languages = points?.length ? new Set(points) : null
  const quote = (s:string) => '"'+s.replaceAll('"','""')+'"'
  const scope = languages && languages.size<=64 && [...languages].every(n=>/[\p{L}\p{N}]/u.test(n))
    ? ' AND 語言 : ('+[...languages].map(quote).join(' OR ')+')' : ''
  type Hit = {cursor:number,字組:string,語言:string,讀音:string,註釋:string}
  const result = new Map<number,Hit>()
  const query=db.query<Hit,[string]>('SELECT rowid AS cursor,字組,語言,讀音,註釋 FROM langs WHERE langs MATCH ? ORDER BY rowid')
  for(let i=0;i<letters.length;i+=64){
    const match='字組 : ('+letters.slice(i,i+64).map(quote).join(' OR ')+')'+scope
    for(const r of query.iterate(match)){
      if(result.has(r.cursor)|| (languages&&!languages.has(r.語言)))continue
      if(r.字組.split(/\s+/u).some(c=>chars.has(c)))result.set(r.cursor,r)
    }
  }
  const rows=[...result.values()]
  return letters.length<=64 ? rows : rows.sort((a,b)=>a.cursor-b.cursor)
}
