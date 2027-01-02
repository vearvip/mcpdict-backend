// Shared by the read-only API and the browser's downloaded tables.
import simplified from 'tongwen-dict/dist/t2s-char.json' with { type: 'json' }
import { keys, specs } from './formats.js'
import { splitForms } from './forms.js'

// Unicode canonical normalization maps some compatibility ideographs to
// unified characters. Keep those code points distinct, including in notes.
export function nfc(s) {
  return /[\uf900-\ufaff\u{2f800}-\u{2fa1f}]/u.test(s)
    ? s.replace(/[^\uf900-\ufaff\u{2f800}-\u{2fa1f}]+/gu, (t) =>
        t.normalize('NFC'),
      )
    : s.normalize('NFC')
}
const traditional = new RegExp(
  '[' + Object.keys(simplified).join('') + ']',
  'gu',
)
const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const wide = {
  '．': '.',
  '－': '-',
  '（': '(',
  '）': ')',
  '［': '[',
  '］': ']',
  '〈': '<',
  '〉': '>',
}
export const fold = (text) =>
  text.replace(/ɡ/g, 'g').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => digits.indexOf(c))
export const simplify = (text) =>
  text.replace(traditional, (c) => simplified[c])
export const wordKey = (text) => nfc(fold(simplify(text)).toLowerCase())
// Case folding is appropriate for text and spelling, not for IPA.
// Retain the existing all-caps shorthand for plain Latin words (JIT).
export const wordTerm = (text) => [
  wordKey(text),
  nfc(fold(text)),
  /^[A-Z]{2,}$/.test(text),
]
export const wordFields = ([head, ipa, note, spelling]) => [
  wordKey([head, note, spelling].join('\n')),
  nfc(fold(ipa || '')),
]
export function wordContains(fields, terms) {
  for (const [plain, ipa, caps] of terms)
    if (
      !fields[0].includes(plain) &&
      !fields[1].includes(ipa) &&
      !(caps && fields[1].includes(plain))
    )
      return false
  return true
}
// Upstream uses three distinct wave characters as placeholders in notes.
// Do not fold any of them in IPA. Preserve the 115 on-disk representation.
export const noteWaves = (text) => text.replace(/[〜∼]/gu, '~')
const storedKey = (text) => fold(simplify(text)).replace(/\s+/gu, '').replace(/～/g, '~')
export const noteKey = (text) => noteWaves(storedKey(text))
// Canonical equivalence may reorder a later combining mark, so keep the
// literal sequence too. Field separators must not create searchable joins.
export function noteViews(text, render = true, forStorage = false) {
  const raw = forStorage ? storedKey(text) : noteKey(text)
  let fields = raw
  if (render && raw.includes('*')) {
    const shown = raw.replace(/\*([^*])\*/gu, '~')
    if (shown !== raw) fields += '\x01' + shown
  }
  const canonical = nfc(fields)
  return canonical === fields ? fields : fields + '\x01' + canonical
}
export const queryKeys = (raw) => {
  const canonical = nfc(raw)
  return canonical === raw ? [raw] : [canonical, raw]
}
export const noteTerms = (text) =>
  [...new Set(text.trim().split(/\s+/u).filter(Boolean).map(noteKey))].map(
    queryKeys,
  )
const baxter = '白－沙上古'
export const bsKey = (text) =>
  text.replace(/[．－（）［］〈〉]/gu, (c) => wide[c]).replace(/^\*(?=.)/, '')
const unstar = (s) =>
  s.length > 4 && s.startsWith('**') && s.endsWith('**') ? s.slice(2, -2) : s
const layouts = new Map(specs.filter((s) => s.multiple).map((s) => [s.id, s]))
export const schemeTable = (name) => layouts.has(keys[name])
export function defaultSlots(name, formats) {
  const spec = layouts.get(keys[name])
  if (!spec || !formats?.[spec.id]) return true
  const selected = formats[spec.id]
  return spec.options.every(
    ({ id }) =>
      +id >= 200 || selected.includes(id) === spec.defaults.includes(id),
  )
}
export const hasDescription = (name, raw) =>
  raw.includes('〚') || name === baxter || schemeTable(name)
export function parseChars(text) {
  // URLSearchParams decodes an unescaped plus as a space in pasted links.
  text = text.replace(/\bU (?=[a-f0-9]{4,6}\b)/gi, 'U+')
  const set = new Set()
  for (const part of text.split(/(U\+[0-9a-z]*)/gi)) {
    if (/^U\+/i.test(part)) {
      if (!/^U\+[0-9a-f]{1,6}$/i.test(part)) continue
      const n = parseInt(part.slice(2), 16)
      if (n && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff)) {
        const c = String.fromCodePoint(n)
        if (!/[\s\p{Cc}]/u.test(c)) set.add(c)
      }
    } else
      for (const c of part)
        if (
          /[\p{Script=Han}\p{Co}〇□\u{20000}-\u{2fa1f}\u{30000}-\u{3347f}]/u.test(
            c,
          )
        )
          set.add(c)
  }
  return [...set]
}
export function readingFields(value, name, formats = {}) {
  const spec = layouts.get(keys[name])
  const raw = unstar(value.trim())
  const descriptions = [],
    sounds = []
  if (spec) {
    const pos = raw.indexOf('{')
    const fields = (pos < 0 ? raw : raw.slice(0, pos)).split('/')
    if (fields.length >= spec.options.length) {
      const selected = formats?.[spec.id] ?? spec.defaults
      spec.options.forEach(({ id }, i) => {
        if (!fields[i]) return
        if (+id >= 200) descriptions.push([id, fields[i]])
        else if (selected.includes(id)) sounds.push(fields[i])
      })
      if (pos >= 0) descriptions.push([null, raw.slice(pos)])
      return { sounds, descriptions }
    }
  }
  let cut = raw.indexOf('〚')
  if (cut < 0 && name === baxter) cut = raw.search(/\s+[(（]/u)
  if (cut >= 0) descriptions.push([null, raw.slice(cut)])
  const key = (cut < 0 ? raw : raw.slice(0, cut)).trim()
  if (key) sounds.push(key)
  return { sounds, descriptions }
}
export function reverseKeys(raw, name, formats) {
  return [
    ...new Set(
      splitForms(raw, name).flatMap(
        (v) => readingFields(v, name, formats).sounds,
      ),
    ),
  ]
}
export function singleReading(name, raw) {
  return raw && !schemeTable(name) && name !== baxter &&
    !/[\t/／∕⁄、,，;；|〚*]/u.test(raw)
}
export function makeMatcher({
  queryStr = '',
  queryType,
  formats = {},
  alternatives = {},
  exactReading = false,
}) {
  const note = queryType === 'zhushi'
  const terms = noteTerms(queryStr)
  const compound = !note && !exactReading && terms.length > 1
  const plans = new Map()
  function plan(name) {
    if (plans.has(name)) return plans.get(name)
    const key = name === baxter ? bsKey : (s) => s
    const inputs = [
      queryStr,
      ...(exactReading ? [] : alternatives?.[name] || []),
    ]
    const needles = [
      ...new Set(
        inputs
          .filter(Boolean)
          .flatMap((s) =>
            exactReading ? [nfc(fold(key(s)))] : queryKeys(fold(key(s))),
          )
          .filter(Boolean),
      ),
    ]
    const descTerms = note || compound ? terms : [queryKeys(noteKey(queryStr))]
    const result = { key, needles, descTerms }
    plans.set(name, result)
    return result
  }
  return (name, raw = '', comment = '', prepared = false) => {
    if (!terms.length || /[\0\x01\x02]/.test(queryStr)) return []
    const { key, needles, descTerms } = plan(name)
    // Avoid allocating split lists, sets or presentation metadata for
    // the common single-reading case. A paired marker still uses the parser.
    if (singleReading(name, raw)) {
      if (note) {
        const text = prepared ? comment : noteViews(comment || '')
        return terms.every((keys) => keys.some((t) => text.includes(t)))
          ? [{ value: raw, prefix: false }]
          : []
      }
      const part = fold(raw.trim()),
        canonical = nfc(part)
      let hit = false
      for (const t of needles) {
        if (exactReading) {
          if (canonical === t) return [{ value: raw, prefix: true }]
        } else if (part.startsWith(t) || canonical.startsWith(t))
          return [{ value: raw, prefix: true }]
        else if (part.includes(t) || canonical.includes(t)) hit = true
      }
      return hit ? [{ value: raw, prefix: false }] : []
    }
    const matches = []
    const noteText = note || compound ? (prepared ? comment : noteViews(comment || '')) : ''
    const missing = note || compound
      ? terms.filter((keys) => !keys.some((k) => noteText.includes(k)))
      : []
    if (note && missing.length && !hasDescription(name, raw || '')) return []
    for (const value of splitForms(raw || '', name)) {
      const { sounds, descriptions } = readingFields(value, name, formats)
      const reveal = []
      const covered = new Set()
      if (!exactReading)
        for (const [id, label] of descriptions) {
          const text = noteViews(label, false)
          for (const t of descTerms)
            if (t.some((k) => text.includes(k))) {
              covered.add(t)
              if (id && !reveal.includes(id)) reveal.push(id)
            }
        }
      let prefix = false
      // A reading search may combine a historical field with an ordinary
      // note, but cannot match an ordinary note alone or borrow a second form.
      const explained = (note || covered.size > 0) && missing.every((t) => covered.has(t))
      if (!explained) reveal.length = 0
      let hit = explained
      if (!note)
        for (const sound of sounds) {
          const part = fold(key(sound))
          const canonical = nfc(part)
          for (const t of needles) {
            if (exactReading) {
              if (canonical === t) hit = prefix = true
            } else if (canonical.includes(t) || part.includes(t)) {
              hit = true
              if (canonical.startsWith(t) || part.startsWith(t)) prefix = true
            }
          }
        }
      if (hit) matches.push({ value, prefix, ...(reveal.length && { reveal }) })
    }
    return matches
  }
}
