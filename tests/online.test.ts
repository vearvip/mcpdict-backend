import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { canonicalText, serverDigest } from '../src/online'

test('table identity distinguishes all content including order, repeated entries, metadata and spaces', () => {
  const table = {
    kind: 'word' as const,
    name: '甲',
    metadata: { 簡稱: '甲', 聲調: '55', sourceRevision: 'abc' },
    rows: [
      ['及', 'ka1', '來 不~', ''],
      ['𠮷', 'jit', '吉', 'jí'],
    ],
  }
  const ref = canonicalText(table)
  expect(ref).toBe(
    '["MCPDict-v1","word","甲",[["簡稱","甲"],["聲調","55"]],[["及","ka1","來 不~",""],["𠮷","jit","吉","jí"]]]',
  )
  expect(
    canonicalText({
      ...table,
      metadata: { 聲調: '55', sourceRevision: 'def', 簡稱: '甲' },
    }),
  ).toBe(ref)
  for (const changed of [
    { kind: 'char' as const },
    { name: '乙' },
    { metadata: { ...table.metadata, 聲調: '35' } },
    { rows: [...table.rows].reverse() },
    { rows: [...table.rows, table.rows[1]] },
    { rows: [['及', 'ka1', '來不~', ''], table.rows[1]] },
    { rows: [table.rows[0], ['𠮷', 'jit', '吉', 'jí']] },
  ])
    expect(canonicalText({ ...table, ...changed })).not.toBe(ref)
})

test('only a complete matching archive in the visible source can authorize removal', () => {
  const db = new Database(':memory:')
  try {
    db.run(
      'CREATE TABLE archives(id TEXT,point TEXT,source TEXT,count INTEGER,metadata TEXT)',
    )
    db.run(
      'CREATE TABLE words(archive TEXT,head TEXT,ipa TEXT,note TEXT,spelling TEXT)',
    )
    db.run(
      `INSERT INTO archives VALUES ('MCPDict/甲','甲','MCPDict',1,'{"簡稱":"甲"}'),('atlas','甲','方音圖鑑',1,'{"簡稱":"甲"}')`,
    )
    db.run(`INSERT INTO words VALUES ('atlas','字','zi','一','')`)
    const check = () => serverDigest(db, { kind: 'word', name: '甲' })
    expect(check()).toBeNull()
    db.run(`INSERT INTO words VALUES ('MCPDict/甲','字','zi','一','')`)
    const ref = check()
    expect(ref).toMatch(/^[a-f0-9]{64}$/)
    db.run("UPDATE words SET note='二' WHERE archive='MCPDict/甲'")
    expect(check()).not.toBe(ref)
    db.run('UPDATE archives SET count=2')
    expect(check()).toBeNull()
  } finally {
    db.close()
  }
})

test('character checks respect exact language and full metadata, reject ambiguous names', () => {
  const db = new Database(':memory:')
  try {
    db.run('CREATE VIRTUAL TABLE info USING fts5(簡稱,聲調)')
    db.run("INSERT INTO info VALUES ('甲','55')")
    db.run('CREATE TABLE site_coordinates(system TEXT)')
    db.run("INSERT INTO site_coordinates VALUES ('WGS84')")
    db.run('CREATE VIRTUAL TABLE langs USING fts5(字組,語言,讀音,註釋)')
    db.run("INSERT INTO langs VALUES ('及','甲 乙','ki','來 不~')")
    const check = () => serverDigest(db, { kind: 'char', name: '甲' })
    expect(check()).toBeNull()
    db.run("INSERT INTO langs VALUES ('及','甲','ki','來 不~')")
    const ref = check()
    expect(ref).toMatch(/^[a-f0-9]{64}$/)
    db.run("UPDATE info SET 聲調='22'")
    expect(check()).not.toBe(ref)
    db.run("INSERT INTO info VALUES ('甲','55')")
    expect(check()).toBeNull()
  } finally {
    db.close()
  }
})
