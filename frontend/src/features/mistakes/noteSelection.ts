import type { Anchor, Mistake, NoteField } from './api'

export function locate(text: string, anchor: Anchor) {
  if (text.startsWith(anchor.quote, anchor.start)) return anchor.start
  const index = text.indexOf(anchor.quote)
  return index >= 0 && index === text.lastIndexOf(anchor.quote) ? index : -1
}

export function selectedPassage(root: HTMLElement, item: Mistake) {
  const selection = window.getSelection()
  if (!selection?.rangeCount || selection.isCollapsed) return null
  const range = selection.getRangeAt(0)
  const common = range.commonAncestorContainer
  const fieldEl = (common instanceof Element ? common : common.parentElement)?.closest<HTMLElement>('[data-note-field]')
  if (!fieldEl || !root.contains(fieldEl)) return null
  const field = fieldEl.dataset.noteField as NoteField
  // Number buttons and KaTeX's duplicate accessibility tree are not source text.
  const parts = Array.from(fieldEl.querySelectorAll<HTMLElement>('[data-at]'))
    .filter(el => range.intersectsNode(el))
  if (!parts.length) return null
  function offset(el: HTMLElement, node: Node, pos: number, end: boolean) {
    if (!el.dataset.atomic && el.contains(node)) {
      const prefix = document.createRange()
      prefix.selectNodeContents(el)
      prefix.setEnd(node, pos)
      return Number(el.dataset.at) + prefix.toString().length
    }
    return Number(end ? el.dataset.end : el.dataset.at)
  }
  const start = offset(parts[0], range.startContainer, range.startOffset, false)
  const end = offset(parts[parts.length - 1], range.endContainer, range.endOffset, true)
  const quote = item[field].slice(start, end)
  return quote.trim() ? { anchor: { field, start, quote }, target: range.cloneRange() } : null
}
