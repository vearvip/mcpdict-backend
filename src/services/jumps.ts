import {
  noteViews,
  noteWaves,
  bsKey,
  fold,
  queryKeys,
  readingFields,
} from '../shared/searchMatch.js'
import { splitForms } from '../shared/forms.js'
import type { Block, Index } from './projection'

// Sparse checkpoints keep UTF-16 search offsets and source rows aligned.
// Never use the text itself to decide that two source rows are the same.
const STRIDE = 16
const offsets = new WeakMap<Block, Uint32Array>()
function noteOffsets(block: Block) {
  let jumps = offsets.get(block)
  if (!jumps) {
    const text = block.notes
    jumps = new Uint32Array(Math.ceil(block.sounds.length / STRIDE))
    let p = 0
    for (let i = 1; i < jumps.length; i++) {
      for (let j = 0; j < STRIDE; j++) p = text.indexOf('\0', p) + 1
      jumps[i] = p
    }
    offsets.set(block, jumps)
  }
  return jumps
}
export function noteStart(block: Block, at: number, minRow: number) {
  const jumps = noteOffsets(block)
  let i = Math.floor(minRow / STRIDE),
    end = jumps.length
  while (i + 1 < end) {
    const mid = (i + end) >>> 1
    if (jumps[mid] <= at) i = mid
    else end = mid
  }
  return { row: i * STRIDE, pos: jumps[i] }
}

// A multi-term reading query may need the comment for this exact row.
export function preparedComment(block: Block, i: number) {
  const text = block.notes
  if (!text) return ''
  const j = Math.floor(i / STRIDE)
  let start = noteOffsets(block)[j]
  for (let k = j * STRIDE; k < i; k++) start = text.indexOf('\0', start) + 1
  const end = text.indexOf('\0', start)
  return text.slice(start, end < 0 ? text.length : end).split('\x02', 1)[0]
}
function soundBook(index: Index) {
  const starts = new Uint32Array(index.sounds.length + 1)
  const parts = new Array<string>(index.sounds.length)
  const fallback: number[] = []
  for (let i = 0; i < parts.length; i++) {
    const s = index.sounds[i]
    if (s.charCodeAt(0) === 0 && !index.compiled[i]) fallback.push(i)
    const field = index.compiled[i] || s
    starts[i + 1] = starts[i] + field.length + 1
    parts[i] = field
  }
  return { starts, text: parts.join('\x02'), fallback }
}
const books = new WeakMap<Index, ReturnType<typeof soundBook>>()

// Only a candidate filter. Actual field type, prefix, options and aliases
// are checked separately. Skip straight to the next distinct sound on a hit.
export function soundCandidates(
  index: Index,
  keys: Set<string>,
  ranks: Uint8Array,
) {
  let book = books.get(index)
  if (!book) {
    book = soundBook(index)
    books.set(index, book)
  }
  const { starts, text, fallback } = book
  ranks.fill(1)
  for (const i of fallback) ranks[i] = 0
  for (const k of keys) {
    let lo = 0,
      at = text.indexOf(k)
    while (at >= 0) {
      let hi = starts.length - 1
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1
        if (starts[mid] <= at) lo = mid
        else hi = mid
      }
      ranks[lo] = 0
      at = text.indexOf(k, starts[lo + 1])
    }
  }
}

export function prepare(index: Index) {
  if (books.has(index)) return
  for (let i = 0; i < index.compiled.length; i++) {
    const fields = index.compiled[i]
    if (!fields) continue
    const cut = fields.indexOf('\x01') + 1
    if (cut < fields.length && /[〜∼]/u.test(fields))
      index.compiled[i] = fields.slice(0, cut) + noteWaves(fields.slice(cut))
  }
  for (const block of index.blocks) {
    if (block.notes) {
      block.notes = noteWaves(block.notes)
      noteOffsets(block)
    }
    // These ids have a dedicated per-table pool. Keep raw probes on
    // exact/alias queries, and normalize optional notation for partial ones.
    if (block.name === '白－沙上古')
      for (const id of block.sounds) {
        if (index.compiled[id]) continue
        const raw = index.sounds[id].replace(/^\0/, '')
        const keys: string[] = [],
          desc: string[] = []
        for (const form of splitForms(raw, block.name)) {
          const fields = readingFields(form, block.name)
          for (const s of fields.sounds) keys.push(...queryKeys(fold(bsKey(s))))
          for (const [, d] of fields.descriptions)
            desc.push(noteViews(d, false))
        }
        index.compiled[id] = keys.join('\0') + '\x01' + desc.join('\0')
      }
  }
  books.set(index, soundBook(index))
}

// Keep the common negative path in a small typed-array loop.
export function nextSound(ids: Uint32Array, ranks: Uint8Array, i: number) {
  while (i < ids.length && ranks[ids[i]] === 1) i++
  return i
}
