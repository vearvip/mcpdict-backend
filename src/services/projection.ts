import { prepare } from './jumps'
import type { Database } from 'bun:sqlite'
import {
  closeSync,
  openSync,
  readSync,
  existsSync,
  statSync,
  renameSync,
  unlinkSync,
  writeFileSync,
  chmodSync,
} from 'node:fs'
import { join, dirname } from 'node:path'
import { perSnapshot } from './personalSearch'
import { splitForms } from '../shared/forms.js'
import {
  noteViews,
  nfc,
  fold,
  schemeTable,
  queryKeys,
  hasDescription,
  readingFields,
} from '../shared/searchMatch.js'

// Physical row IDs remain in source order. Strings occur once per distinct
// value. Store prepared note fields separately from IPA, with explicit row boundaries.
export type Block = {
  first: number
  name: string
  sounds: Uint32Array
  groups: Uint32Array
  notes: string
}
export type Index = {
  blocks: Block[]
  compiled: string[]
  sounds: string[]
  labels: string[]
  groups: Uint32Array
  count: number
}
const signature = 'MCPQ115.5'
const indexName = 'search-115.bin'
const CHUNK = 32768
const enc = new TextEncoder(),
  dec = new TextDecoder()
const pack = (x: string) => Bun.zstdCompressSync(enc.encode(x))
export const unpack = (x: Uint8Array) => dec.decode(Bun.zstdDecompressSync(x))
function* generate(db: Database, out: Index) {
  const labelIds = new Map<string, number>(),
    groupIds = new Map<string, number>(),
    soundIds = new Map<string, number>()
  function intern(map: Map<string, number>, arr: string[], s: string) {
    const found = map.get(s)
    if (found != null) return found
    const id = arr.length
    arr.push(s)
    map.set(s, id)
    return id
  }
  // Complex records are compiled once for the default reading schemes.
  // Custom schemes and exact lookups always use the original field parser.
  const tableIds = new Map<string, Map<string, number>>()
  function internSound(map: Map<string, number>, name: string, s: string) {
    const existing = map.get(s)
    if (existing !== undefined) return existing
    const id = out.sounds.length
    map.set(s, id)
    const part = fold(s.trim())
    if (!part || /[\t/／∕⁄、,，;；|〚*\0]/u.test(s) || part !== nfc(part)) {
      out.sounds.push('\0' + s)
      if (name !== '白－沙上古' && !/[\0\x01]/u.test(s)) {
        const readings: string[] = [],
          notes: string[] = []
        for (const form of splitForms(s, name)) {
          const fields = readingFields(form, name)
          for (const sound of fields.sounds)
            readings.push(...queryKeys(fold(sound)))
          for (const [, field] of fields.descriptions)
            notes.push(noteViews(field, false, true))
        }
        out.compiled.push(readings.join('\0') + '\x01' + notes.join('\0'))
      } else out.compiled.push('')
    } else {
      out.sounds.push(part)
      out.compiled.push('')
    }
    return id
  }
  let size = 0
  out.groups = new Uint32Array(1 << 18)
  function group(s: string) {
    if (!/\s/u.test(s) && s) return intern(labelIds, out.labels, s)
    let id = groupIds.get(s)
    if (id != null) return id
    id = 0x80000000 + size
    const parts = s.split(/\s+/u)
    if (size + parts.length + 1 > out.groups.length) {
      const next = new Uint32Array(
        Math.max(size + parts.length + 1, out.groups.length * 2),
      )
      next.set(out.groups)
      out.groups = next
    }
    const pos = size++
    for (let j = 0; j < parts.length; j++)
      if (parts[j] && parts.indexOf(parts[j]) === j)
        out.groups[size++] = intern(labelIds, out.labels, parts[j])
    out.groups[pos] = size - pos - 1
    groupIds.set(s, id)
    return id
  }
  const physical = db
    .query("select 1 from sqlite_master where name='langs_content'")
    .get()
  const sql = physical
    ? 'select id,c0,c1,c2,c3 from langs_content where id>? order by id limit ?'
    : 'select rowid,字組,語言,讀音,註釋 from langs where rowid>? order by rowid limit ?'
  const read = db.query(sql)
  let last = Number.MIN_SAFE_INTEGER
  while (true) {
    const rows = read.values(last, CHUNK) as [
      number,
      string,
      string,
      string,
      string,
    ][]
    if (!rows.length) break
    let start = 0
    while (start < rows.length) {
      const [first, , name] = rows[start]
      let pool = soundIds
      if (schemeTable(name) || name === '白－沙上古' || name === '鄭張上古') {
        if (!tableIds.has(name)) tableIds.set(name, new Map())
        pool = tableIds.get(name)!
      }
      let end = start + 1
      while (
        end < rows.length &&
        rows[end][2] === name &&
        rows[end][0] === first + end - start
      )
        end++
      const sounds = new Uint32Array(end - start),
        groups = new Uint32Array(end - start)
      const notes: string[] = []
      let hasNotes = false
      for (let i = start; i < end; i++) {
        const [, head, , sound, comment] = rows[i]
        groups[i - start] = group(head || '')
        sounds[i - start] = internSound(pool, name, sound || '')
        let t = comment
          ? noteViews(comment, true, true).replaceAll('\x02', '\x01')
          : ''
        if (sound && hasDescription(name, sound)) {
          t += '\x02'
          for (const form of splitForms(sound, name))
            for (const [, field] of readingFields(form, name).descriptions)
              t += '\x01' + noteViews(field, false, true)
        }
        if (t.includes('\0')) t = t.replaceAll('\0', '\x01')
        hasNotes ||= !!t
        notes.push(t)
      }
      out.count += end - start
      out.blocks.push({
        first,
        name,
        sounds,
        groups,
        notes: hasNotes ? notes.join('\0') : '',
      })
      start = end
    }
    last = rows.at(-1)![0]
    if (out.count % (CHUNK * 10) === 0) Bun.gc(true)
    yield
  }
  out.groups = out.groups.subarray(0, size)
}
function empty(): Index {
  return {
    blocks: [],
    compiled: [],
    sounds: [],
    labels: [],
    groups: new Uint32Array(),
    count: 0,
  }
}
export function fingerprint(path: string) {
  const hash = new Bun.CryptoHasher('sha256')
  const fd = openSync(path, 'r'),
    buffer = Buffer.allocUnsafe(1024 * 1024)
  try {
    let n
    while ((n = readSync(fd, buffer)) > 0) hash.update(buffer.subarray(0, n))
  } finally {
    closeSync(fd)
  }
  return hash.digest('hex')
}
function stable(file: string) {
  const st = statSync(file, { bigint: true })
  if (
    (existsSync(file + '-wal') && statSync(file + '-wal').size) ||
    (existsSync(file + '-journal') && statSync(file + '-journal').size)
  )
    throw Error('需要静态快照')
  return [st.ino, st.size, st.mtimeNs, st.ctimeNs].join('/')
}
const location = (file: string) => join(dirname(file), indexName)
export function buildIndex(db: Database, target = location(db.filename)) {
  const file = db.filename,
    stamp = stable(file),
    sha = fingerprint(file)
  if (target !== location(file)) throw Error('请在数据库同目录生成查询索引')
  const out = empty()
  for (const _ of generate(db, out)) {
  }
  if (!out.count || stable(file) !== stamp)
    throw Error('数据库为空或构建期间发生变化')
  const tmp = target + '.' + process.pid + '.part'
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    try {
      const h = new Bun.CryptoHasher('sha256')
      function write(a: Uint8Array) {
        h.update(a)
        writeFileSync(fd, a)
      }
      const { blocks, groups, ...info } = out
      const meta = pack(
        JSON.stringify({
          ...info,
          groupCount: groups.length,
          blocks: blocks.map((b) => [
            b.first,
            b.name,
            b.sounds.length,
            Buffer.byteLength(b.notes),
          ]),
        }),
      )
      write(enc.encode(signature + sha))
      write(new Uint8Array(new Uint32Array([meta.length]).buffer))
      write(meta)
      write(new Uint8Array(groups.buffer, 0, groups.byteLength))
      for (const b of blocks) {
        write(new Uint8Array(b.sounds.buffer))
        write(new Uint8Array(b.groups.buffer))
        if (b.notes.length) write(enc.encode(b.notes))
      }
      writeFileSync(fd, h.digest())
    } finally {
      closeSync(fd)
    }
    if (stable(file) !== stamp) throw Error('快照已变化')
    chmodSync(tmp, 0o644)
    renameSync(tmp, target)
  } catch (err) {
    unlinkSync(tmp)
    throw err
  }
  console.log(
    '查询索引',
    out.count,
    out.labels.length,
    out.sounds.length,
    out.groups.length,
    out.blocks.length,
    statSync(target).size,
  )
}
// Deferred verification is used only during worker startup. The decoded
// projection remains private until the database and sidecar both verify.
function load(
  db: Database,
  deferred?: { expected: string },
): Index | undefined {
  const file = db.filename
  if (
    db.inTransaction ||
    !file ||
    file === ':memory:' ||
    !existsSync(location(file))
  )
    return
  const stamp = stable(file)
  let remaining = statSync(location(file)).size
  const fd = openSync(location(file), 'r')
  try {
    const h = new Bun.CryptoHasher('sha256')
    function read(n: number, body = true) {
      if (!Number.isSafeInteger(n) || n < 0 || n > remaining)
        throw Error('索引长度无效')
      remaining -= n
      const u = Buffer.allocUnsafeSlow(n)
      let pos = 0
      while (pos < n) {
        const len = readSync(fd, u, pos, n - pos, null)
        if (!len) throw Error('索引不完整')
        pos += len
      }
      if (body) h.update(u)
      return u
    }
    const head = read(signature.length + 64).toString()
    if (!head.startsWith(signature)) throw Error('索引格式不符')
    const expected = head.slice(signature.length)
    if (deferred) deferred.expected = expected
    else if (expected !== fingerprint(file)) throw Error('索引与数据版本不符')
    const metaLength = read(4).readUInt32LE()
    const meta = JSON.parse(unpack(read(metaLength)))
    const links = new Uint32Array(read(meta.groupCount * 4).buffer)
    const blocks = meta.blocks.map(
      ([first, name, n, m]: [number, string, number, number]) => {
        const sounds = new Uint32Array(read(n * 4).buffer),
          groups = new Uint32Array(read(n * 4).buffer)
        return { first, name, sounds, groups, notes: read(m).toString() }
      },
    )
    if (
      !read(32, false).equals(h.digest()) ||
      remaining !== 0 ||
      stable(file) !== stamp
    )
      throw Error('索引校验失败')
    return { ...meta, blocks, groups: links }
  } finally {
    closeSync(fd)
  }
}
const verified = new WeakMap<Database, Index>()
export async function warmVerified(db: Database, start: () => Promise<string>) {
  const file = db.filename
  if (file && file !== ':memory:' && existsSync(location(file))) {
    try {
      const stamp = stable(file)
      const digest = start().catch(() => null)
      const deferred = { expected: '' }
      const candidate = load(db, deferred)
      if (
        candidate &&
        deferred.expected === (await digest) &&
        stable(file) === stamp
      )
        verified.set(db, candidate)
    } catch {
      // Reuse the synchronous validator and its normal stale-file fallback.
    }
  }
  try {
    warm(db)
  } finally {
    verified.delete(db)
  }
}
const get = perSnapshot((db: Database) => {
  let data: Index | undefined
  try {
    data = verified.get(db) ?? load(db)
  } catch (e) {
    console.warn('回退为按当前快照重建查询索引', String(e))
  }
  if (data) {
    prepare(data)
    Bun.gc(true)
  }
  const index = data || empty()
  return { index, iter: data ? null : generate(db, index) }
})
export function projection(db: Database) {
  const state = get(db)
  if (state.iter) {
    for (const _ of state.iter) {
    }
    state.iter = null
    prepare(state.index)
  }
  return state.index
}
export function warm(db: Database) {
  const state = get(db)
  function step() {
    if (!state.iter) return
    if (state.iter.next().done) {
      state.iter = null
      prepare(state.index)
    } else setTimeout(step, 1)
  }
  if (state.iter) setTimeout(step, 1)
}
