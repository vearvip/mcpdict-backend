import { noteStart, soundCandidates, nextSound, preparedComment } from './jumps'
import type { Database } from 'bun:sqlite'
import { perSnapshot } from './personalSearch'
import {
  makeMatcher,
  singleReading,
  bsKey,
  fold,
  noteTerms,
  nfc,
  queryKeys,
  noteKey,
  defaultSlots,
  hasDescription,
  schemeTable,
} from '../shared/searchMatch.js'
import { projection, type Index } from './projection'
export { warm } from './projection'

type Row = {
  cursor: number
  字組: string
  語言: string
  讀音: string
  註釋: string
}
type Result = {
  key: string
  ids: Uint32Array | Float64Array | number[]
  hits: string[]
  labels: string[]
  byLabel: Map<string, Uint32Array | Float64Array | number[]>
}
const stateFor = perSnapshot(() => ({
  broad: null as Result | null,
  recent: new Map<string, Result>(),
}))
type Match = ReturnType<typeof makeMatcher>
function rank(forms: ReturnType<Match>) {
  return !forms.length ? 0 : forms.some((x) => x.prefix) ? 2 : 1
}
function narrow(
  db: Database,
  q: any,
  allowed: Set<string> | null,
  key: string,
  match: Match,
): Result {
  const byLabel = new Map<string, number[]>(),
    first = new Set<string>(),
    hits = new Set<string>()
  const prefix: number[] = [],
    rest: number[] = []
  const scope = new Set<string>(q.dialectList),
    skip = new Set(q.cachePoints)
  const expr = [...scope]
    .map((n) => '"' + n.replaceAll('"', '""') + '"')
    .join(' OR ')
  const stmt = db.query<Row, [string]>(
    'SELECT rowid cursor,* FROM langs WHERE 語言 MATCH ? ORDER BY rowid',
  )
  for (const row of stmt.iterate(expr)) {
    if (!scope.has(row.語言) || skip.has(row.語言)) continue
    const kind = rank(match(row.語言, row.讀音, row.註釋))
    if (!kind) continue
    let valid = false
    for (const c of row.字組.split(/\s+/u)) {
      if (!c || (allowed && !allowed.has(c) && !c.startsWith('□'))) continue
      if (kind === 2) first.add(c)
      let ids = byLabel.get(c)
      if (!ids) byLabel.set(c, (ids = []))
      if (ids.at(-1) !== row.cursor) ids.push(row.cursor)
      valid = true
    }
    if (valid) {
      hits.add(row.語言)
      ;(kind === 2 ? prefix : rest).push(row.cursor)
    }
  }
  const labels = [...first]
  for (const c of byLabel.keys()) if (!first.has(c)) labels.push(c)
  return { key, ids: prefix.concat(rest), hits: [...hits], labels, byLabel }
}

// A primary reading can be shared between many tables. Only memoize a
// decision across languages when neither aliases nor table formats apply.
export function collect(
  db: Database,
  q: any,
  allowed: Set<string> | null,
  key: string,
  match: Match,
): Result {
  const scope = q.dialectList?.length ? new Set<string>(q.dialectList) : null
  const skip = new Set(q.cachePoints)
  if (
    !q.queryStr ||
    /[\0\x01\x02]/.test(q.queryStr) ||
    (scope && [...scope].every((n) => skip.has(n)))
  )
    return { key, ids: [], hits: [], labels: [], byLabel: new Map() }
  if (
    scope &&
    scope.size <= 8 &&
    [...scope].every((n) => /[\p{L}\p{N}]/u.test(n))
  )
    return narrow(db, q, allowed, key, match)
  return indexed(projection(db), q, allowed, key, match, scope, skip)
}
// Advance raw and canonical occurrences independently. A missing alternative
// must not rescan the tail of a long block for each hit in the other form.
function occurrences(text: string, keys: string[]) {
  let a = text.indexOf(keys[0])
  let b = keys.length > 1 ? text.indexOf(keys[1]) : -1
  return (start: number) => {
    if (a >= 0 && a < start) a = text.indexOf(keys[0], start)
    if (b >= 0 && b < start) b = text.indexOf(keys[1], start)
    return a < 0 ? b : b < 0 ? a : Math.min(a, b)
  }
}
function indexed(
  index: Index,
  q: any,
  allowed: Set<string> | null,
  key: string,
  match: Match,
  scope: Set<string> | null,
  skip: Set<unknown>,
): Result {
  const { blocks, groups, labels: chars, sounds } = index
  const permitted = allowed
    ? Uint8Array.from(chars, (c) => Number(c.startsWith('□') || allowed.has(c)))
    : null
  const labels: string[] = [],
    hits = new Set<string>()
  const counts = new Uint32Array(chars.length),
    hasPrefix = new Uint8Array(chars.length)
  const seen: number[] = []
  // Two bits per row, with zero words skipped on the second pass.
  const matched = new Uint32Array(Math.ceil(index.count / 16))
  const ranks = new Uint8Array(sounds.length)
  const used = new Uint8Array(blocks.length)
  const notes = q.queryType === 'zhushi'
  const terms = noteTerms(q.queryStr).sort((a, b) => b[0].length - a[0].length)
  let numRows = 0,
    numPrefix = 0,
    links = 0,
    offset = 0
  function count(c: number, r: number) {
    if (permitted && !permitted[c]) return
    if (!counts[c]++) seen.push(c)
    if (r === 2 && !hasPrefix[c]) {
      hasPrefix[c] = 1
      labels.push(chars[c])
    }
    links++
  }
  const needle = nfc(fold(q.queryStr))
  const rawNeedles = queryKeys(fold(q.queryStr)),
    descNeedles = queryKeys(noteKey(q.queryStr))
  const compound = !notes && !q.exactReading && terms.length > 1
  if (!notes && needle.length >= 2)
    soundCandidates(index, new Set([...rawNeedles, ...descNeedles]), ranks)
  function classify(
    name: string,
    sid: number,
    special: boolean,
    standard: boolean,
  ) {
    const raw = sounds[sid]
    if (raw.charCodeAt(0) === 0 || (standard && name === '白－沙上古')) {
      const fields = index.compiled[sid]
      if (!standard || !fields)
        return rank(match(name, raw.replace(/^\0/, ''), ''))
      const cut = fields.indexOf('\x01')
      let found = false
      for (const t of rawNeedles) {
        const pos = fields.indexOf(t)
        if (pos < 0 || pos >= cut) continue
        if (
          !pos ||
          fields.charCodeAt(pos - 1) === 0 ||
          fields.lastIndexOf('\0' + t, cut - 1) >= 0
        )
          return 2
        found = true
      }
      if (found) return 1
      for (const t of descNeedles) if (fields.indexOf(t, cut + 1) >= 0) return 1
      return 0
    }
    if (special) return rank(match(name, raw, ''))
    if (q.exactReading) return raw === needle ? 2 : 0
    const at = raw.indexOf(needle)
    return at === 0 ? 2 : at > 0 ? 1 : 0
  }
  let blockNo = -1
  for (const block of blocks) {
    blockNo++
    const { name, sounds: ids, groups: heads } = block
    const start = offset
    offset += ids.length
    if ((scope && !scope.has(name)) || skip.has(name)) continue
    const special =
      !!q.alternatives?.[name] || name === '白－沙上古' || schemeTable(name)
    const standard =
      !q.exactReading &&
      !q.alternatives?.[name] &&
      defaultSlots(name, q.formats)
    const useBook =
      !special ||
      (standard && (name !== '白－沙上古' || bsKey(q.queryStr) === q.queryStr))
    const text = block.notes
    // Only blocks containing every term can supply the extra historical
    // description path. Always keep the ordinary literal sound path.
    const described =
      compound && terms.every((keys) => keys.some((k) => text.includes(k)))
    const skipRanks = useBook && !described && needle.length >= 2
    let pos = 0
    const locate = notes ? occurrences(text, terms[0]) : null
    let next = locate ? locate(0) : 0
    if (next < 0) continue
    const before = numRows
    for (let i = 0; i < ids.length; i++) {
      let r = 0
      if (!notes) {
        if (skipRanks) {
          i = nextSound(ids, ranks, i)
          if (i >= ids.length) break
        }
        const sid = ids[i]
        if (described && hasDescription(name, sounds[sid])) {
          r = rank(
            match(
              name,
              sounds[sid].replace(/^\0/, ''),
              preparedComment(block, i),
              true,
            ),
          )
        } else if (useBook && ranks[sid]) {
          r = ranks[sid] - 1
        } else {
          r = classify(name, sid, special, standard && useBook)
          if (useBook) ranks[sid] = r + 1
        }
      } else {
        if (next < 0) break
        if (next - pos > 32) {
          const jump = noteStart(block, next, i)
          if (jump.row > i) {
            i = jump.row
            pos = jump.pos
          }
        }
        let end = text.indexOf('\0', pos)
        while (end >= 0 && next >= end) {
          i++
          pos = end + 1
          end = text.indexOf('\0', pos)
        }
        if (end < 0) end = text.length
        const sid = ids[i]
        const from = pos
        pos = end + 1
        next = locate!(pos)
        r = 1
        if (terms.length > 1) {
          const comment = text.slice(from, end)
          for (let k = 1; k < terms.length; k++)
            if (!terms[k].some((t) => comment.includes(t))) {
              r = 0
              break
            }
          // A combination cannot borrow the other reading's position.
          if (
            r &&
            sounds[sid].charCodeAt(0) === 0 &&
            hasDescription(name, sounds[sid])
          )
            r = rank(
              match(
                name,
                sounds[sid].slice(1),
                comment.split('\x02', 1)[0],
                true,
              ),
            )
        }
      }
      if (!r) continue
      const g = heads[i],
        prev = links
      if (g < 0x80000000) count(g, r)
      else {
        const j = g - 0x80000000
        for (let k = j + 1; k <= j + groups[j]; k++) count(groups[k], r)
      }
      if (links === prev) continue
      const slot = start + i
      matched[slot >>> 4] |= r << ((slot & 15) * 2)
      if (r === 2) numPrefix++
      numRows++
    }
    if (before !== numRows) {
      hits.add(name)
      used[blockNo] = 1
    }
  }
  // Allocate each row ID exactly once in the map order and once per
  // distinct headword. No JS arrays proportional to the number of hits.
  const Words = blocks.some(
    (b) => b.first < 0 || b.first + b.sounds.length > 0x100000000,
  )
    ? Float64Array
    : Uint32Array
  const ids = new Words(numRows),
    postings = new Words(links)
  const byLabel = new Map<string, Uint32Array | Float64Array>()
  offset = 0
  for (const c of seen) {
    const size = counts[c]
    if (!hasPrefix[c]) labels.push(chars[c])
    byLabel.set(chars[c], postings.subarray(offset, offset + size))
    counts[c] = offset
    offset += size
  }
  let p = 0,
    tail = numPrefix
  offset = 0
  blockNo = -1
  for (const { first, groups: heads } of blocks) {
    const start = offset
    offset += heads.length
    if (!used[++blockNo]) continue
    for (let slot = start; slot < offset; slot++) {
      const word = matched[slot >>> 4]
      if (!word) {
        slot |= 15
        continue
      }
      const r = (word >>> ((slot & 15) * 2)) & 3
      if (!r) continue
      const i = slot - start
      const g = heads[i],
        id = first + i
      ids[r === 2 ? p++ : tail++] = id
      if (g < 0x80000000) postings[counts[g]++] = id
      else {
        const j = g - 0x80000000
        for (let k = j + 1; k <= j + groups[j]; k++) {
          const c = groups[k]
          if (!permitted || permitted[c]) postings[counts[c]++] = id
        }
      }
    }
  }
  return { key, ids, labels, byLabel, hits: [...hits] }
}
const queryRows = (db: Database) =>
  db.query<Row, [string]>(
    db.query("select 1 from sqlite_master where name='langs_content'").get()
      ? 'SELECT l.id cursor,c0 字組,c1 語言,c2 讀音,c3 註釋 FROM json_each(?) j CROSS JOIN langs_content l ON l.id=j.value'
      : 'SELECT rowid cursor,字組,語言,讀音,註釋 FROM langs WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid',
  )

export function literalPage(db: Database, input: any) {
  const {
    after = 0,
    mapLabel,
    range,
    formats,
    alternatives,
    queryType,
    dialectList,
    cachePoints,
    exactReading,
  } = input
  if (
    !Number.isSafeInteger(after) ||
    after < 0 ||
    typeof input.queryStr !== 'string' ||
    !['duyin', 'zhushi'].includes(queryType)
  )
    throw Error('请检查查询条件')
  const queryStr = input.queryStr.trim()
  const q = {
    queryStr,
    queryType,
    dialectList,
    cachePoints,
    range,
    formats,
    alternatives,
    exactReading: Boolean(exactReading && queryType === 'duyin'),
  }
  const state = stateFor(db)
  const key = JSON.stringify(q)
  const match = makeMatcher(q)
  const allowed =
    range && queryType === 'duyin'
      ? new Set(
          db
            .query<{ 漢字: string }, [string]>(
              'SELECT 漢字 FROM mcpdict WHERE 分類 MATCH ?',
            )
            .all('"' + range.replaceAll('"', '""') + '"')
            .map((x) => x.漢字),
        )
      : null
  let result = state.broad?.key === key ? state.broad : state.recent.get(key)
  if (!result) {
    result = collect(db, q, allowed, key, match)
    if (result.ids.length > 250000) Bun.gc(true)
    // Bound retained postings, never the returned hits. A small query
    // between pages must not evict a multi-million-row scan.
    if (result.ids.length + result.byLabel.size > 60000) state.broad = result
    else {
      if (state.recent.size >= 4)
        state.recent.delete(state.recent.keys().next().value!)
      state.recent.set(key, result)
    }
  }
  const { ids, hits, labels, byLabel } = result
  const batch =
    input.mapReadings && queryType === 'duyin' && mapLabel === undefined
  const end = after + (batch ? 8192 : 100)
  const wanted =
    mapLabel !== undefined
      ? [mapLabel || labels[after]]
      : labels.slice(after, end)
  let rowids: number[]
  if (batch) rowids = Array.from(ids.slice(after, end))
  else {
    const selected = new Set<number>()
    for (const c of wanted)
      for (const id of byLabel.get(c) || []) selected.add(id)
    rowids = [...selected].sort((a, b) => a - b)
  }
  const variants = new Set<string>()
  const data = []
  const rows = queryRows(db)
  const params = JSON.stringify(rowids)
  // Avoid materializing a second large copy for very broad pages.
  const page = rowids.length <= 8192 ? rows.all(params) : rows.iterate(params)
  for (const row of page) {
    if (batch)
      for (const c of row.字組.split(/\s+/u))
        if (byLabel.has(c)) variants.add(c)
    // For a single sound with no hidden fields the note predicate was
    // evaluated in full before pagination. No second parsing is necessary.
    if (queryType === 'zhushi' && singleReading(row.語言, row.讀音)) {
      data.push({ ...row, matchedPrefix: false })
      continue
    }
    const matchedForms = match(row.語言, row.讀音, row.註釋)
    if (matchedForms.length)
      data.push(
        matchedForms.length === 1 &&
          matchedForms[0].value === row.讀音 &&
          !matchedForms[0].reveal
          ? { ...row, matchedPrefix: matchedForms[0].prefix }
          : { ...row, matchedForms },
      )
  }
  const nextCursor = (
    batch ? ids.length > end : mapLabel === undefined && labels.length > end
  )
    ? end
    : null
  return {
    data,
    hits,
    variants: batch ? [...variants] : mapLabel !== undefined ? labels : wanted,
    nextCursor,
    ...(batch && { mapBatch: true }),
    ...(cachePoints?.length && {
      cache: { query: queryStr, allowed: allowed ? [...allowed] : null },
      ...(!batch && nextCursor === null && { serverLabels: labels }),
    }),
  }
}
