import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { deflateSync } from 'node:zlib'
import { searchWords } from '../src/routes/words'
import { searchIndexedWords } from '../src/services/personalWords'
import {
  characterPage,
  characterRows,
} from '../src/services/personalCharacters'

function fixture() {
  const db = new Database(':memory:')
  db.run(
    'CREATE TABLE archives(id TEXT PRIMARY KEY,point TEXT,source TEXT,count INTEGER)',
  )
  db.run(
    'CREATE TABLE words(archive TEXT,head TEXT,ipa TEXT,note TEXT,spelling TEXT,searchable TEXT)',
  )
  db.run(
    "INSERT INTO archives VALUES ('a','甲','MCPDict',3),('b','乙','MCPDict',2),('c','丁','方音圖鑑',1)",
  )
  db.run('CREATE TABLE personal_word_index(version INTEGER)')
  db.run('INSERT INTO personal_word_index VALUES (1)')
  db.run(
    'CREATE TABLE personal_postings(ch TEXT PRIMARY KEY,n INTEGER,ids BLOB)',
  )
  const postings = new Map<string, number[]>()
  const rows = [
    ['a', '朝', 'ti̯au', '日头', 'zhāo'],
    ['a', '日頭', 'jit', '太阳\n天体', ''],
    ['a', '日頭', 'jit2', '太阳\n天体', ''],
    ['b', '𠮷', 'jit', '吉祥', ''],
    ['b', '日頭', 'lit', '太阳', ''],
    ['c', '日頭', 'jit', '太阳', ''],
  ]
  for (const [n, row] of rows.entries()) {
    const text = row.slice(1).join('\n').replace('頭', '头')
    db.run('INSERT INTO words VALUES (?,?,?,?,?,?)', [...row, text])
    for (const ch of new Set(text)) {
      if (!postings.has(ch)) postings.set(ch, [])
      postings.get(ch)!.push(n + 1)
    }
  }
  for (const [ch, ids] of postings) {
    const deltas = Uint32Array.from(ids, (v, i) => v - (ids[i - 1] || 0))
    db.run('INSERT INTO personal_postings VALUES (?,?,?)', [
      ch,
      ids.length,
      deflateSync(Buffer.from(deltas.buffer)),
    ])
  }
  return db
}

test('indexed and merged word searches agree on ordering, intersections, scope, exact head, notes and paging', () => {
  const db = fixture()
  try {
    for (const options of [
      { text: '' },
      { text: '天' },
      { text: '𠮷' },
      { text: '日头' },
      { text: '太阳' },
      { text: 'jit 太阳' },
      { text: '太阳', exact: '日頭' },
      { text: '吉', exact: '日頭' },
      { text: '不在库中' },
      { text: '日', points: [] },
      { text: '日', points: ['甲', '丁', '无效'] },
      { text: 'i', byLanguage: true },
      { text: '', sourceOrder: true, points: ['甲'] },
      { text: '日', sourceOrder: true, points: ['甲', '乙'] },
      { text: 'jit', points: ['乙'] },
      { text: '日', points: ['丁'] },
    ]) {
      for (const variation of [
        { pageSize: 1 },
        { pageSize: 1, offset: 1 },
        { exportAll: true },
        { countsOnly: true },
        { countsOnly: true, includeMapNotes: true },
        { countsOnly: true },
        { offset: 2, pageSize: 1 },
      ]) {
        const q = { ...options, ...variation }
        const expected = searchWords(db, q)
        const actual = searchIndexedWords(
          db,
          q,
          q.text.split(' ').filter(Boolean),
          false,
        )
        expect(actual).toEqual(expected)
      }
    }
    // No accidental cross-pollination of the archive visibility policy.
    const q = { text: '日', countsOnly: true }
    expect(searchIndexedWords(db, q, ['日'], true)?.total).toBe(5)
    expect(searchIndexedWords(db, q, ['日'], false)?.total).toBe(4)
    db.run('DELETE FROM personal_word_index')
    expect(searchIndexedWords(db, q, ['日'], false)).toBeNull()
  } finally {
    db.close()
  }
})

test('cached character rows keep distinct groups across page boundaries and maps, in database order', () => {
  const db = new Database(':memory:')
  try {
    db.run('CREATE TABLE langs(字組 TEXT, 語言 TEXT)')
    const insert = db.query('INSERT INTO langs VALUES(?,?)')
    const labels = Array.from({ length: 104 }, (_, i) =>
      String.fromCodePoint(0x4e00 + i),
    )
    insert.run('一 丁', '甲')
    for (const label of labels.slice(2)) insert.run(label, '乙')
    insert.run(labels[100] + ' 一', '丙')
    insert.run('丁 丁', '丁')
    const sql =
      'SELECT rowid AS id,字組 AS labels,語言 AS language FROM langs ORDER BY rowid'
    const q = (after: number, label?: string, range?: string) =>
      characterPage(
        db,
        sql,
        [],
        range,
        () => (range ? new Set(['丁']) : null),
        after,
        label,
      )
    const first = q(0)
    expect(first.nextCursor).toBe(100)
    expect(first.variants).toEqual(labels.slice(0, 100))
    expect(first.data.length).toBe(101)
    expect(q(0)).toEqual(first)
    expect(q(100).variants).toEqual(labels.slice(100))
    expect(q(100).data.length).toBe(5)
    expect(q(100).nextCursor).toBeNull()
    expect(q(0, '一').data.map((r: any) => r.語言)).toEqual(['甲', '丙'])
    expect(q(0, '')).toEqual(q(0, '一'))
    expect(q(0, '丁').variants).toEqual(labels)
    expect(q(0, '丁').data.length).toBe(2)
    expect(q(0, undefined, 'scope').hits).toEqual(['甲', '丁'])
    expect(q(0).hits).toEqual(['甲', '乙', '丙', '丁'])
    insert.run('一', '戊')
    expect(q(0, '一').hits).toEqual(['甲', '乙', '丙', '丁', '戊'])
    expect(q(0, '一').data.length).toBe(3)
  } finally {
    db.close()
  }
})

test('a cached character does not survive a change of language filters or a rollback', () => {
  const db = new Database(':memory:')
  try {
    db.run('CREATE VIRTUAL TABLE langs USING fts5(字組,語言,讀音,註釋)')
    db.run("INSERT INTO langs VALUES('東','甲','tung','')")
    const all = '字組 : "東"'
    const one = '字組 : "東" AND 語言 : "乙"'
    expect(characterRows(db, all)).toHaveLength(1)
    expect(characterRows(db, one)).toHaveLength(0)
    db.run('BEGIN')
    db.run("INSERT INTO langs VALUES('東','乙','tong','')")
    expect(characterRows(db, one)).toHaveLength(1)
    expect(characterRows(db, all)).toHaveLength(2)
    db.run('ROLLBACK')
    expect(characterRows(db, all)).toHaveLength(1)
    expect(characterRows(db, one)).toHaveLength(0)
  } finally {
    db.close()
  }
})
