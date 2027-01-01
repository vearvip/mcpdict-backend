import { Database } from 'bun:sqlite'
import { afterAll, expect, test } from 'bun:test'
import { searchWords } from '../src/routes/words'

const db = new Database(':memory:')
db.run('CREATE TABLE archives(id TEXT PRIMARY KEY, point TEXT, source TEXT)')
db.run(
  'CREATE TABLE words(archive TEXT,head TEXT,ipa TEXT,note TEXT,spelling TEXT,searchable TEXT)',
)
db.run(
  "INSERT INTO archives VALUES ('a','甲','MCPDict'),('b','甲','Other'),('c','乙','MCPDict')",
)
const insert = db.query("INSERT INTO words VALUES(?,?,?,?, '', ?)")
insert.run('a', '月光', 'ŋyt', '月亮', '月光 ŋyt 月亮')
for (const id of ['a', 'b'])
  insert.run(id, '日頭', 'jit', '太陽\n天體', '日头 jit 太阳 天体')
insert.run('b', '日頭', 'jit2', '', '日头 jit2')
insert.run('c', '日頭', 'a', '別點', '日头 a 别点')
insert.run('c', '日頭', 'b', '別點', '日头 b 别点')
afterAll(() => db.close())

const overview = {
  points: ['甲'],
  text: '',
  countsOnly: true,
  includeMapNotes: true,
}
const head = { ...overview, exact: '日頭' }
const expected = {
  counts: [{ point: '甲', count: 2 }],
  mapNotes: { 甲: '日頭  太陽\n天體' },
  total: 2,
}

test('counts and notes honor the exact head, merged sources and submitted terms together', () => {
  expect(searchWords(db, overview)).toEqual({
    counts: [{ point: '甲', count: 3 }],
    mapNotes: {},
    total: 3,
  })
  expect(searchWords(db, head)).toEqual(expected)
  expect(searchWords(db, { ...head, includeMapNotes: false })).toEqual({
    ...expected,
    mapNotes: {},
  })
  for (const text of ['太阳', '太陽', '太陽  JIT', '天體'])
    expect(searchWords(db, { ...head, text })).toEqual({
      ...expected,
      counts: [{ point: '甲', count: 1 }],
      total: 1,
    })
  expect(searchWords(db, { ...head, text: '月' })).toEqual({
    counts: [],
    mapNotes: {},
    total: 0,
  })
  expect(searchWords(db, { ...head, points: [] })).toEqual({
    counts: [],
    mapNotes: {},
    total: 0,
  })
  expect(searchWords(db, { ...head, points: ['乙'] })).toEqual({
    counts: [{ point: '乙', count: 2 }],
    mapNotes: { 乙: '日頭  別點' },
    total: 2,
  })
})

test('matched entries paginate by original row, full files and merged lists have separate scopes', () => {
  const matched = { ...head, countsOnly: false, pageSize: 1 }
  expect(searchWords(db, matched)).toMatchObject({
    entries: [{ head: '日頭', ipa: 'jit', note: '太陽\n天體' }],
    nextCursor: 1,
  })
  expect(searchWords(db, { ...matched, offset: 1 })).toMatchObject({
    entries: [{ head: '日頭', ipa: 'jit2' }],
    nextCursor: null,
  })
  const file = {
    ...overview,
    countsOnly: false,
    exportAll: true,
    sourceOrder: true,
  }
  expect(searchWords(db, file)).toMatchObject({
    entries: [{ head: '月光' }, { ipa: 'jit' }, { ipa: 'jit2' }],
    nextCursor: null,
  })
  expect(searchWords(db, { ...file, source: 'MCPDict' })).toMatchObject({
    entries: [{ head: '月光' }, { ipa: 'jit' }],
    nextCursor: null,
  })
})

test('overview de-duplicates a single archive and invalidates cached counts after an update', () => {
  const point = { ...overview, points: ['乙'] }
  expect(searchWords(db, point).total).toBe(2)
  insert.run('c', '日頭', 'a', '別點', '日头 a 别点')
  expect(searchWords(db, point).total).toBe(2)
  insert.run('c', '天', 'tin', '天空', '天 tin 天空')
  expect(searchWords(db, point).total).toBe(3)
  expect(searchWords(db, { ...point, countsOnly: false }).entries).toHaveLength(
    3,
  )
  expect(searchWords(db, { ...overview, points: [] }).total).toBe(0)
  expect(searchWords(db, { ...overview, points: undefined }).total).toBe(6)
})
