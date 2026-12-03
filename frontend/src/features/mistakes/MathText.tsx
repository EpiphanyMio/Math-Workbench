import katex from 'katex'
import 'katex/dist/katex.min.css'
import styles from './view.module.css'

type Part = { raw: string; text: string; display?: boolean }
const closing: Record<string, string> = { '$': '$', '$$': '$$', '\\(': '\\)', '\\[': '\\]' }

function findEnd(text: string, start: number, delimiter: string) {
  let braces = 0
  for (let i = start; i < text.length; i++) {
    if (braces === 0 && text.startsWith(delimiter, i)) return i
    if (text[i] === '\\') i++
    else if (text[i] === '{') braces++
    else if (text[i] === '}') braces = Math.max(0, braces - 1)
  }
  return -1
}

function looksLikeFormula(line: string) {
  const withoutLabels = line.replace(/\\(?:text|operatorname)\{[^{}]*\}/g, '')
  if (/[\p{Script=Han}。；，：？！]/u.test(withoutLabels)) return false
  if (/\\[a-zA-Z]+/.test(line)) return true
  return /[_^=]/.test(line) && /^[\w\s+*/=^().,{}[\]|<>!'-]+$/.test(line) && !/[a-z]{2,}/i.test(line)
}

export function splitMath(text: string): Part[] {
  // Standalone TeX pasted into a field can also span multiple lines.
  if (/^\s*\\begin\{(\w+\*?)\}[\s\S]*\\end\{\1\}\s*$/.test(text)) {
    return [{ raw: text, text: text.trim(), display: true }]
  }
  const parts: Part[] = []
  function addText(value: string) {
    for (const line of value.split(/(\r?\n)/)) {
      if (!line) continue
      const math = !/\\[()[\]]|\$/.test(line) && looksLikeFormula(line)
      parts.push(math ? { raw: line, text: line.trim(), display: false } : { raw: line, text: line.replace(/\\\$/g, '$') })
    }
  }
  const tokens = /\\[\s\S]|\$\$?/g
  let offset = 0
  for (let match = tokens.exec(text); match; match = tokens.exec(text)) {
    const open = match[0]
    const close = closing[open]
    if (!close) continue
    const end = findEnd(text, tokens.lastIndex, close)
    if (end < 0) continue
    addText(text.slice(offset, match.index))
    parts.push({ raw: text.slice(match.index, end + close.length), text: text.slice(tokens.lastIndex, end), display: open === '$$' || open === '\\[' })
    offset = tokens.lastIndex = end + close.length
  }
  addText(text.slice(offset))
  return parts
}

export function MathText({ text, excerpt = false, inline = false }: { text: string; excerpt?: boolean; inline?: boolean }) {
  const parts = splitMath(text)
  // An automatic title should never end in the middle of a TeX command.
  let remaining = 60
  return <span style={{ whiteSpace: 'pre-wrap' }}>{parts.map((part, index) => {
    if (excerpt && remaining <= 0) return null
    if (excerpt && part.display === undefined && (part.text.includes('\n') || part.text.length > remaining)) {
      const prefix = part.text.split(/\r?\n/)[0].slice(0, remaining)
      remaining = 0
      return prefix + '…'
    }
    remaining -= part.text.length
    if (part.display === undefined) return part.text
    const displayMode = part.display && !inline
    try {
      const html = katex.renderToString(part.text, {
        displayMode, throwOnError: true, trust: false, output: 'htmlAndMathml',
      })
      return <span key={index} className={displayMode ? styles.displayMath : undefined}
        style={{ whiteSpace: 'normal' }} dangerouslySetInnerHTML={{ __html: html }} />
    } catch (cause) {
      if (!(cause instanceof katex.ParseError)) throw cause
      return <span key={index} className={styles.formulaError} title={cause.message}>公式有误：{part.text}</span>
    }
  })}</span>
}
