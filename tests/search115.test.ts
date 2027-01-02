import { Database } from 'bun:sqlite'
import { test, expect } from 'bun:test'
import { literalPage } from '../src/services/literal'
import { buildIndex } from '../src/services/projection'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
function fixture(path = ':memory:') {
  const db = new Database(path)
  db.run(
    "CREATE VIRTUAL TABLE langs USING fts5 (字組,語言,讀音,註釋,tokenize='unicode61 remove_diacritics 0')",
  )
  const put = db.query('INSERT INTO langs VALUES(?,?,?,?)')
  put.run('甲 乙', '郫縣', 'pæ̞̃3/ka2', '收 ɡ 尾')
  put.run('甲', '郫縣', 'ɡe2', 'niɔ⁵³')
  put.run('丙', '郫縣', 'age1、ge1', 'ɡātha')
  put.run('丙', '郫縣', 'pi2', '站*丙*')
  put.run('丁', '郫縣', 'x〚甲〛/z〚乙〛', '注')
  put.run('戊', '中原音韻', 'foo/a/b/c/d', '另')
  put.run('己', '普通話', 'a/b/c/d/e', '')
  put.run('庚', '中原音韻', 'a/b/c/d/e', '')
  return db
}
test('Large index, scoped lookup, dictionary and map agree for reordered IPA and mixed annotations', () => {
  const db = fixture()
  for (const [queryType, term, count] of [
    ['duyin', 'pæ̃', 1],
    ['duyin', 'pæ̞̃3', 1],
    ['duyin', 'pæ̞̃3', 1],
    ['duyin', 'ge', 2],
    ['zhushi', 'niɔ53', 1],
    ['zhushi', '收g尾', 1],
    ['zhushi', 'gātha', 1],
    ['zhushi', 'ɡa', 1],
    ['zhushi', '站～', 1],
    ['zhushi', '甲 乙', 0],
    ['zhushi', '乙 注', 1],
  ]) {
    const q = { queryType, queryStr: term }
    const narrow = literalPage(db, { ...q, dialectList: ['郫縣'] })
    const all = literalPage(db, q)
    expect(all.data.length).toBe(count)
    expect(all).toEqual(narrow)
    if (queryType === 'duyin')
      expect(literalPage(db, { ...q, mapReadings: true }).data).toEqual(
        narrow.data,
      )
  }
  db.close()
})
test('A raw string can be a multi-reading entry in one table and a set of alternative schemes in another', () => {
  const db = fixture()
  const q = { queryType: 'duyin', queryStr: 'a', exactReading: true }
  expect(literalPage(db, q).variants).toEqual(['己'])
  expect(
    literalPage(db, { ...q, exactReading: false, queryStr: 'foo' }).variants,
  ).toEqual([])
  expect(
    literalPage(db, { ...q, formats: { zyyy_display: ['0'] } }).variants,
  ).toEqual(['己', '庚'])
  expect(
    literalPage(db, {
      ...q,
      exactReading: false,
      queryStr: 'foo',
      formats: { zyyy_display: ['0'] },
    }).variants,
  ).toEqual(['戊'])
  expect(
    literalPage(db, {
      ...q,
      exactReading: false,
      queryStr: 'notthere',
      alternatives: { 郫縣: ['ge'] },
    }).variants,
  ).toEqual(['甲', '丙'])
  db.close()
})
test('Stored projection, stale snapshot and truncated file give complete pages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'q115-'))
  try {
    const file = join(dir, 'mcpdict.db')
    let db = fixture(file)
    buildIndex(db)
    db.close()
    const q = { queryType: 'zhushi', queryStr: '收g尾' }
    db = new Database(file)
    expect(literalPage(db, q).variants).toEqual(['甲', '乙'])
    db.run("insert into langs values('子','郫縣','ki','收g尾')")
    expect(literalPage(db, q).variants).toEqual(['甲', '乙', '子'])
    db.close()
    writeFileSync(join(dir, 'search-115.bin'), 'bad')
    db = new Database(file, { readonly: true })
    expect(literalPage(db, q).variants).toEqual(['甲', '乙', '子'])
    db.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
