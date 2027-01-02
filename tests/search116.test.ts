import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { literalPage } from '../src/services/literal'
import { makeMatcher } from '../src/shared/searchMatch.js'

test('Bitset and note jumps preserve offsets at word and block boundaries, aliases, compound terms and split forms', () => {
  const db = new Database(':memory:')
  db.run('create virtual table langs using fts5(字組,語言,讀音,註釋)')
  const insert = db.query('insert into langs values(?,?,?,?)')
  for (let j = 0; j < 12; j++) {
    const lang = ['鄭張上古', '白－沙上古'][j] || '測試' + j
    for (let k = 0; k < 67 + j; k++) {
      const ipa =
        k % 5 === 0
          ? 'ge/age'
          : k % 7 === 0
            ? 'pi〚書九〛/pe〚幽2〛'
            : k % 3 === 0
              ? 'ã3'
              : 'C－［a］（n） (dialect)'
      const note =
        (k === 0 ? '𠀀'.repeat(130) : '') +
        (k % 2 ? '〜 候' : '∼候') +
        (k % 3 ? '乙 ẽ' : '甲 ẽ')
      insert.run('字', lang, ipa, note)
    }
  }
  const raw = db.query('select rowid id,* from langs').all() as any[]
  for (const queryType of ['duyin', 'zhushi']) {
    for (const queryStr of [
      'ge',
      'ẽ',
      'ẽ',
      'ã',
      'ã3',
      'π',
      '候',
      '候 甲',
      '～候',
      '∼候',
      '𠀀',
      '書九 幽2',
      '書九 乙',
      '幽2 甲',
      'dialect',
      'C-[a](n)',
      'C－［a］（n）',
    ]) {
      const q = { queryType, queryStr, alternatives: { 測試5: ['pi'] } }
      const match = makeMatcher(q)
      const expected = raw
        .filter((r) => match(r.語言, r.讀音, r.註釋).length)
        .map((r) => r.id)
      const r = literalPage(db, q)
      expect(r.data.map((x) => x.cursor)).toEqual(expected)
      expect(r.variants.length).toBe(expected.length ? 1 : 0)
    }
  }
  db.close()
})

import {
  buildIndex,
  fingerprint,
  warmVerified,
} from '../src/services/projection'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Parallel preload verifies the snapshot and falls back if a helper fails or the database has changed', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'warm116-'))
  const file = join(dir, 'mcpdict.db')
  const q = { queryType: 'zhushi', queryStr: '站' }
  try {
    const write = new Database(file)
    write.run('create virtual table langs using fts5(字組,語言,讀音,註釋)')
    write.run("insert into langs values('甲','保定','ge','站')")
    buildIndex(write)
    for (const stale of [false, true]) {
      if (stale) write.run("insert into langs values('乙','保定','ga','車站')")
      for (const fn of [
        async () => fingerprint(file),
        async () => {
          throw Error('no worker')
        },
      ]) {
        const db = new Database(file, { readonly: true })
        await warmVerified(db, fn)
        expect(literalPage(db, q).variants).toEqual(
          stale ? ['甲', '乙'] : ['甲'],
        )
        db.close()
      }
    }
    write.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
