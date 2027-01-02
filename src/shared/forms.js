// A slash can separate readings, authors' reconstructions, or parts of a note.
// Keep the same boundaries as DictionaryPronunciations in MCPDict-iOS 1.0.22.
const composite = new Set(['廣韻', '中唐', '中原音韻', '東干甘肅話'])
const closing = {
  '(': ')',
  '（': '）',
  '{': '}',
  '〚': '〛',
  '[': ']',
  '［': '］',
}
const delimiters = '/／∕⁄、,，;；|'
export function splitForms(raw, language) {
  const fields = composite.has(language)
  if (
    !raw ||
    !/[\t/／∕⁄、,，;；|]/.test(raw) ||
    (fields && !raw.includes('\t'))
  )
    return [raw]
  const stack = [],
    forms = []
  let start = 0
  for (let i = 0; i < raw.length; ++i) {
    const c = raw[i]
    if (c === '\t' || (!fields && !stack.length && delimiters.includes(c))) {
      const part = raw.slice(start, i).trim()
      if (part) forms.push(part)
      start = i + 1
      stack.length = 0
    } else if (c === stack.at(-1)) stack.pop()
    else if (closing[c]) stack.push(closing[c])
  }
  const last = raw.slice(start).trim()
  if (last) forms.push(last)
  if (forms.length < 2) return [raw]
  if (
    language === '鄭張上古' &&
    last.endsWith('〛') &&
    last.includes('〚') &&
    forms.slice(0, -1).every((x) => !x.includes('〚'))
  ) {
    const position = last.slice(last.indexOf('〚'))
    for (let i = 0; i < forms.length - 1; ++i) forms[i] += position
  }
  return [...new Set(forms)]
}
