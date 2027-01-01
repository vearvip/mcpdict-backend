// The active DBs are immutable for the life of this
// process. We keep one upstream manifest and server-side digests in memory.
// Downloaded rows are returned to the requesting browser, never installed.
import { Elysia, t } from 'elysia'
import { Database } from 'bun:sqlite'
import { dbClient } from './database'
import { localDatabase } from './database/local'

type Target = { kind: 'char' | 'word'; name: string }
type Fields = Record<string, unknown>
type Entry = Target & {
  blob: string
  bytes: number
  version: string
  area: string
  full: string
  metadata: Fields
}
type Catalog = { revision: string; tables: Entry[] }
type Extract = Target & {
  revision: string
  blob: string
  metadata: Fields
  rows: string[][]
}
let latest: Catalog | undefined
const pending = new Map<string, Promise<Catalog>>()
let jobs = 0
async function run<T>(input: object): Promise<T> {
  if (jobs >= 6) throw Error('正在提取多份表格，请稍后重试。')
  const python = 'python3'
  const script = 'scripts/online_tables.py'
  const proc = Bun.spawn([python, '-I', '-B', script], {
    stdin: new Blob([JSON.stringify(input)]),
    stdout: 'pipe',
    stderr: 'ignore',
  })
  jobs++
  const timeout = setTimeout(() => proc.kill(), 90000)
  try {
    const [raw, code] = await Promise.all([
      new Response(proc.stdout).text(),
      proc.exited,
    ])
    if (code || !raw)
      throw Error('读取失败，请稍后重试。')
    const result = JSON.parse(raw)
    if (result.error) throw Error(result.error)
    return result
  } finally {
    jobs--
    clearTimeout(timeout)
  }
}

// Coalesce public refreshes and never move the active directory backwards
// just because a browser is still using an older pinned revision.
let checkedAt = 0
async function manifest(revision = '') {
  if (latest && (revision === latest.revision || (!revision && Date.now() - checkedAt < 60000)))
    return latest
  let request = pending.get(revision)
  if (!request) {
    // A manual refresh still resolves master. With an unchanged revision,
    // reuse the verified tree and both manifests instead of fetching them.
    const previous = latest
    request = run<Catalog | { revision: string; unchanged: true }>({
      action: 'catalog',
      revision,
      known: previous?.revision,
    })
      .then((catalog) => {
        if ('unchanged' in catalog) {
          if (previous?.revision === catalog.revision) {
            if (!revision) checkedAt = Date.now()
            return previous
          }
          throw Error('在线目录版本不一致，请重新更新目录。')
        }
        if (!revision) {
          latest = catalog
          checkedAt = Date.now()
        }
        return catalog
      })
      .finally(() => pending.delete(revision))
    pending.set(revision, request)
  }
  return request
}

// Keep the v1 serialization identical to web/src/online/canonical.js.
export function canonicalText({
  kind,
  name,
  metadata,
  rows,
}: Target & {
  metadata: Fields
  rows: string[][]
}) {
  const fields = Object.keys(metadata)
    .filter((key) => kind !== 'word' || key !== 'sourceRevision')
    .sort()
    .map((key) => [key, metadata[key]])
  return JSON.stringify(['MCPDict-v1', kind, name, fields, rows])
}

function characters(db: Database, name: string) {
  // info is a large FTS table. Select candidates by index first, then
  // require exact text equality (language names can contain punctuation).
  const phrase = '"' + name.replaceAll('"', '""') + '"'
  const records = db
    .query<
      Fields,
      [string, string]
    >('SELECT * FROM info WHERE info MATCH ? AND 簡稱=?')
    .all('簡稱:' + phrase, name)
  if (records.length !== 1) return null
  const metadata = records[0]
  // APK build logs, example report and derived syllable statistics are
  // server-only side products, not part of the downloaded normalized table.
  // All fields actually in the local table must match; unknown fields fail closed.
  for (const k of ['解析日志', '同音字表', '音節數', '不帶調音節數'])
    delete metadata[k]
  const system = db
    .query<{ system: string }, []>('SELECT system FROM site_coordinates')
    .get()
  if (!system) return null
  metadata.coordinateSystem = system.system
  const rows = db
    .query(
      'SELECT 字組,讀音,註釋 FROM langs WHERE langs MATCH ? AND 語言=? ORDER BY rowid',
    )
    .values('語言:' + phrase, name) as string[][]
  return rows.length ? { metadata, rows } : null
}

function vocabulary(db: Database, name: string) {
  const records = db
    .query<
      { id: string; metadata: string; count: number },
      [string]
    >("SELECT id,metadata,count FROM archives WHERE source='MCPDict' AND point=?")
    .all(name)
  if (records.length !== 1 || records[0].id !== 'MCPDict/' + name) return null
  const archive = records[0]
  const metadata = JSON.parse(archive.metadata)
  const rows = db
    .query(
      'SELECT head,ipa,note,spelling FROM words WHERE archive=? ORDER BY rowid',
    )
    .values(archive.id) as string[][]
  if (!rows.length || rows.length !== archive.count) return null
  return { metadata, rows }
}

export function serverDigest(db: Database, { kind, name }: Target) {
  const content = kind === 'char' ? characters(db, name) : vocabulary(db, name)
  if (!content || content.metadata.簡稱 !== name) return null
  return new Bun.CryptoHasher('sha256')
    .update(canonicalText({ kind, name, ...content }))
    .digest('hex')
}

const digests = new Map<string, string>()
function check(items: Target[]) {
  let words: Database | undefined
  try {
    return items.map(({ kind, name }) => {
      const key = kind + ':' + name
      let digest: string | null = digests.get(key) ?? null
      if (!digest) {
        try {
          const db =
            kind === 'char'
              ? dbClient
              : (words ??= new Database(localDatabase('wordlists.sqlite'), {
                  readonly: true,
                }))
          digest = serverDigest(db, { kind, name })
          if (digest) digests.set(key, digest)
        } catch {
          // Never authorize a deletion on an unavailable database or invalid schema.
          digest = null
        }
      }
      return { kind, name, digest }
    })
  } finally {
    words?.close()
  }
}

const target = {
  kind: t.Union([t.Literal('char'), t.Literal('word')]),
  name: t.String({ minLength: 1, maxLength: 120 }),
}
const sha = t.String({ pattern: '^[a-f0-9]{40}$' })
export const online = new Elysia({ prefix: '/online' })
  .get('/catalog', async () => {
    const { revision, tables } = await manifest()
    return {
      revision,
      tables: tables.map(({ metadata, ...summary }) => summary),
    }
  })
  .post(
    '/extract',
    async ({ body }) => {
      const { revision, kind, name, blob } = body
      const { tables } = await manifest(revision)
      const item = tables.find(
        (t) => t.kind === kind && t.name === name && t.blob === blob,
      )
      if (!item) throw Error('表格和已验证的版本不一致，请更新目录后重试。')
      return run<Extract>({ action: 'extract', item, revision })
    },
    { body: t.Object({ ...target, revision: sha, blob: sha }) },
  )
  .post('/check', ({ body }) => ({ items: check(body.items) }), {
    body: t.Object({ items: t.Array(t.Object(target), { maxItems: 64 }) }),
  })
