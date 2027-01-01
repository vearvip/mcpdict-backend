// From api: bun build tests/bench-personal.ts --target=bun --outfile=.temp-speed/bench.js
// In the original package: bun /path/to/.temp-speed/bench.js --legacy
// In the indexed package: bun /path/to/.temp-speed/bench.js
// Both databases are opened read-only. Columns: case, ms (query only),
// JSON length, JSON SHA-256, RSS MiB. Each invocation starts a fresh process.
import { Database } from 'bun:sqlite'
import { enablePersonalSearch } from '../src/services/personalSearch'
import {
  queryCharsByType,
  queryChars,
  queryVariants,
} from '../src/services/char'
import { searchWords } from '../src/routes/words'
if (!process.argv.includes('--legacy')) enablePersonalSearch()
const words = new Database('wordlists.sqlite', { readonly: true })
const points = words
  .query<{ point: string }, []>(
    'SELECT DISTINCT point FROM archives ORDER BY point',
  )
  .all()
  .map((x) => x.point)
const q = (text: string, opt: object = {}) =>
  searchWords(words, { text, points, pageSize: 100, ...opt })
const map = { countsOnly: true, includeMapNotes: true }
const anno = (query: string, offset = 0, label?: string) =>
  queryCharsByType(query, 'zhushi', [], offset, undefined, undefined, label)
const read = (offset = 0) => queryCharsByType('tsin1', 'duyin', [], offset)
const cases: [string, () => unknown][] = [
  ['char', () => queryChars(queryVariants(['東']), [])],
  ['char-map', () => queryChars(queryVariants(['東']), [])],
  ['anno-1', () => anno('来不')],
  [
    'anno-pages-2..6',
    () => [100, 200, 300, 400, 500].map((offset) => anno('来不', offset)),
  ],
  ['anno-map', () => anno('來不', 0, '及')],
  ['anno-large', () => anno('人')],
  ['anno-large-2', () => anno('人', 100)],
  ['ipa', () => read()],
  ['ipa-2', () => read(100)],
  ['overview', () => q('', map)],
  ['words-1', () => q('人')],
  [
    'words-pages-2..6',
    () => [100, 200, 300, 400, 500].map((offset) => q('人', { offset })),
  ],
  ['words-map', () => q('人', { countsOnly: true })],
  ['words-notes', () => q('人', map)],
  ['words-export', () => q('人', { exportAll: true })],
  ['words-rare', () => q('太阳', map)],
  ['words-rare-split', () => q('太陽', map)],
  ['words-exact', () => q('日頭', { ...map, exact: '日頭' })],
  ['words-full-1', () => q('', { points: ['普通話'], sourceOrder: true })],
  [
    'words-full-2',
    () => q('', { points: ['普通話'], sourceOrder: true, offset: 100 }),
  ],
]
for (const [name, run] of cases) {
  const t0 = performance.now()
  const rows = run()
  const elapsed = performance.now() - t0
  const payload = JSON.stringify(rows)
  const hash = new Bun.CryptoHasher('sha256').update(payload).digest('hex')
  console.log(
    [
      name,
      elapsed.toFixed(2),
      payload.length,
      hash,
      (process.memoryUsage().rss / 1048576).toFixed(0),
    ].join('\t'),
  )
}
