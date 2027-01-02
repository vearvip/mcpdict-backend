import { Database } from 'bun:sqlite'
import { test, expect } from 'bun:test'
import { literalPage } from '../src/services/literal'
function fixture() {
  const db = new Database(':memory:')
  db.run('CREATE VIRTUAL TABLE langs USING fts5(字組,語言,讀音,註釋)')
  return db
}
test('Only active reconstruction slots consume the page. Hidden descriptions can be revealed', () => {
  const db = fixture()
  const insert = db.query('INSERT INTO langs VALUES(?,?,?,?)')
  const fields = Array(24).fill('na')
  fields[1] = 'ka'
  fields[23] = '他紺切'
  for (let i = 0; i < 111; i++)
    insert.run(
      String.fromCodePoint(0x4e00 + i),
      '廣韻',
      fields.join('/'),
      '又 舌',
    )
  fields[0] = 'ka'
  insert.run('末', '廣韻', fields.join('/'), '')
  const q = {
    queryType: 'duyin',
    formats: { mc_display: ['0'] },
    queryStr: 'ka',
  }
  const p = literalPage(db, q)
  expect(p.variants).toEqual(['末'])
  expect(p.nextCursor).toBeNull()
  const r = literalPage(db, {
    ...q,
    queryType: 'zhushi',
    queryStr: '又舌 他紺',
  })
  expect(r.variants.length).toBe(100)
  expect(r.data[0].matchedForms[0].reveal).toEqual(['400'])
  expect(
    literalPage(db, { ...q, queryStr: '他紺', exactReading: true }).data.length,
  ).toBe(0)
  expect(
    literalPage(db, { ...q, formats: { mc_display: ['1'] }, after: 100 })
      .variants.length,
  ).toBe(12)
  expect(q.formats.mc_display).toEqual(['0'])
  db.close()
})
test('Cold language postings and warm row index agree, invalidate after DB changes', () => {
  const db = fixture()
  const add = db.query('INSERT INTO langs VALUES(?,?,?,?)')
  add.run('及', '甲', 'age/ge1', '來 不')
  add.run('圓', '甲', 'ɡe／te', '%_"*')
  const q = { queryStr: 'ge', queryType: 'duyin' }
  expect(literalPage(db, { ...q, dialectList: ['甲'] }).variants).toEqual([
    '及',
    '圓',
  ])
  expect(literalPage(db, { ...q, exactReading: true }).variants).toEqual(['圓'])
  expect(
    literalPage(db, { ...q, queryType: 'zhushi', queryStr: '%_"*' }).variants,
  ).toEqual(['圓'])
  add.run('語', '甲', 'ge', '来不')
  expect(literalPage(db, { ...q, exactReading: true }).variants).toEqual([
    '圓',
    '語',
  ])
  expect(
    literalPage(db, { ...q, queryType: 'zhushi', queryStr: '来不' }).variants,
  ).toEqual(['及', '語'])
  db.close()
})
