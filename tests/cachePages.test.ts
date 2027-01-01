import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { characterPage } from '../src/services/personalCharacters'

test('only the last server page exposes earlier labels for deduplicating a browser cache', () => {
  const db = new Database(':memory:')
  try {
    db.run('CREATE TABLE langs(字組 TEXT, 語言 TEXT)')
    const insert = db.query('INSERT INTO langs VALUES (?, ?)')
    const labels = Array.from({ length: 101 }, (_, i) =>
      String.fromCodePoint(0x6000 + i),
    )
    for (const label of labels) insert.run(label, '甲')
    insert.run('旧', '乙')
    insert.run(labels[0], '丙')
    const sql =
      'SELECT rowid id, 字組 labels, 語言 language FROM langs WHERE 語言 NOT IN (SELECT value FROM json_each(?)) ORDER BY rowid'
    const page = (offset: number, enabled = true, mapLabel?: string) =>
      characterPage(
        db,
        sql,
        ['["乙"]'],
        undefined,
        () => null,
        offset,
        mapLabel,
        enabled,
      )

    const first = page(0)
    expect(first.hits).toEqual(['甲', '丙'])
    expect(first.nextCursor).toBe(100)
    expect(first.data).toHaveLength(101)
    expect(first).not.toHaveProperty('serverLabels')
    const last = page(100)
    expect(last.serverLabels).toEqual(labels)
    expect(last.variants).toEqual(labels.slice(100))
    expect(last.nextCursor).toBeNull()
    expect(page(200).serverLabels).toEqual(labels)
    expect(page(100, false)).not.toHaveProperty('serverLabels')
    const map = page(0, true, labels[0])
    expect(map.variants).toEqual(labels)
    expect(map).not.toHaveProperty('serverLabels')
    expect(map.data).toHaveLength(2)
  } finally {
    db.close()
  }
})
