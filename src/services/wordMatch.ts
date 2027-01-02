import { perSnapshot } from './personalSearch'
import {
  wordTerm,
  wordFields,
  wordContains,
} from '../shared/searchMatch.js'
import type { Database } from 'bun:sqlite'

// The original searchable column and v1 postings do not normalize IPA.
// Reuse a projection per immutable snapshot, including for legacy archives.
const indexFor = perSnapshot((db: Database) => {
  const rows: string[][] = [],
    ids: number[] = []
  for (const r of db
    .query<
      { id: number; head: string; ipa: string; spelling: string; note: string },
      []
    >('select rowid id,head,ipa,note,spelling from words order by rowid')
    .iterate()) {
    rows.push(wordFields([r.head, r.ipa, r.note, r.spelling]))
    ids.push(r.id)
  }
  return { rows, ids, last: '', json: '[]' }
})
export function matchingWordIds(db: Database, text: string) {
  const index = indexFor(db)
  const terms = [...new Set(text.trim().split(/\s+/u))]
    .map(wordTerm)
    .sort((a, b) => b[0].length - a[0].length)
  const key = JSON.stringify(terms)
  if (index.last !== key) {
    const matched = []
    for (let i = 0; i < index.rows.length; i++) {
      if (!wordContains(index.rows[i], terms)) continue
      matched.push(index.ids[i])
    }
    index.json = JSON.stringify(matched)
    index.last = key
  }
  return index.json
}
