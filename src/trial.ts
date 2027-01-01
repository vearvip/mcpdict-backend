import { tableReadings } from './services/personalCharacters'
import { Elysia, t } from 'elysia'
import { dbClient as db } from './database'
import { Database } from 'bun:sqlite'
import { localDatabase } from './database/local'
const phrase = (s: string) => '"' + s.replaceAll('"', '""') + '"'
const table = t.String({ maxLength: 120 })
export const trial = new Elysia()
  .get('/snapshot', () => ({
    ...db.query('select * from site_coordinates').get(),
    tables: db
      .query('select 簡稱,行政區級別,版本,歷史音,方言島,字表來源 from info')
      .all(),
  }))
  .post(
    '/readings',
    ({ body: { points, chars, withIds } }) => tableReadings(db, points, chars, withIds),
    {
      body: t.Object({
        points: t.Optional(t.Array(table, { maxItems: 64 })),
        chars: t.Optional(t.String({ maxLength: 120 })),
        withIds: t.Optional(t.Boolean()),
      }),
    },
  )
  .post(
    '/entry',
    ({ body }) => {
      const char = Array.from(body.char || '')[0]
      if (!char) return null
      return db
        .query('select * from mcpdict where 漢字 match ?')
        .get(phrase(char))
    },
    { body: t.Object({ char: t.String({ maxLength: 10 }) }) },
  )
  .post(
    '/pick',
    ({ body: { level, point, candidates } }) => {
      // The local mcpdict snapshot is stored in Android -c order. Convert
      // iOS's zero-based, half-open character bands to SQLite rowids.
      const first = level === 0 ? 3 : Math.max(2, (level - 1) * 2000 + 1)
      const last = level === 0 ? 6000 : level * 2000
      const data = db
        .query('select 漢字 from mcpdict where rowid between ? and ?')
        .all(first, last)
      if (candidates) return data.map((row) => row.漢字)
      for (let i = 0; i < 100; i++) {
        const c = data[Math.floor(Math.random() * data.length)]?.漢字
        if (
          c &&
          (!point ||
            db
              .query('select rowid from langs where langs match ? limit 1')
              .get('字組 : ' + phrase(c) + ' AND 語言 : ' + phrase(point)))
        )
          return c
      }
      throw Error('请更换难度或语言')
    },
    { body: t.Object({ level: t.Integer({minimum: 0, maximum: 3}), point: t.Optional(table), candidates: t.Optional(t.Boolean()) }) },
  )
  .post(
    '/word-table',
    ({ body: { point } }) => {
      const words = new Database(
        localDatabase('wordlists.sqlite'),
        { readonly: true },
      )
      try {
        return words
          .query(
            "select head,ipa,note,spelling from words join archives a on archive=a.id where a.source != '方音圖鑑' and a.point=?",
          )
          .all(point)
      } finally {
        words.close()
      }
    },
    { body: t.Object({ point: table }) },
  )
