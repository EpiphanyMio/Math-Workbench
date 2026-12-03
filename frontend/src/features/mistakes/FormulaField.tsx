import { useId, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { MathKeyboard } from '../plot/MathKeyboard'
import { splitMath } from './MathText'
import styles from './view.module.css'

type Range = [number, number]
type Props = {
  label: string; value: string; onChange: (value: string) => void
  multiline?: boolean; autoFocus?: boolean; required?: boolean; placeholder?: string
}

function formulaAt(value: string, from: number, to: number) {
  // A partially typed formula can have unmatched braces but still has an editing range.
  const closing: Record<string, string> = { '$': '$', '$$': '$$', '\\(': '\\)', '\\[': '\\]' }
  let open: { start: number; innerStart: number; close: string } | undefined
  for (const match of value.matchAll(/\\[\s\S]|\$\$?/g)) {
    const marker = match[0], at = match.index!
    if (!open) {
      if (closing[marker]) open = { start: at, innerStart: at + marker.length, close: closing[marker] }
    } else if (marker === open.close) {
      const end = at + marker.length
      if ((from >= open.innerStart && to <= at) || (from === open.start && to === end))
        return { start: open.start, end, innerStart: open.innerStart, innerEnd: at }
      open = undefined
    }
  }
  let offset = 0
  for (const part of splitMath(value)) {
    const start = offset
    const end = offset += part.raw.length
    if (part.display !== undefined && part.raw.trim() === part.text && from >= start && to <= end)
      return { start, end, innerStart: start, innerEnd: end }
  }
}

export function FormulaField({ label, value, onChange, multiline, ...attributes }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const nextRange = useRef<Range>()
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (nextRange.current) input.current?.setSelectionRange(...nextRange.current)
    nextRange.current = undefined
  }, [value])

  function replace(start: number, end: number, text: string, range: Range = [text.length, text.length]) {
    const next = value.slice(0, start) + text + value.slice(end)
    const selection: Range = [start + range[0], start + range[1]]
    input.current?.focus({ preventScroll: true })
    if (next === value) input.current?.setSelectionRange(...selection)
    else { nextRange.current = selection; onChange(next) }
  }

  function insert(key: string, range?: Range, wrap?: (arg: string) => string) {
    const el = input.current
    if (!el) return
    const from = el.selectionStart ?? value.length, to = el.selectionEnd ?? from
    const formula = formulaAt(value, from, to)
    const start = formula ? Math.max(from, formula.innerStart) : from
    const end = formula ? Math.min(to, formula.innerEnd) : to
    const selected = value.slice(start, end)
    let text = key
    if (wrap) {
      // Plot accepts plain-text function names. Store the equivalent KaTeX command.
      const name = key.slice(0, -1)
      const fn = name === 'log10' ? '\\log_{10}' : '\\' + name
      text = selected && selected !== '□' ? fn + '\\left(' + selected + '\\right)' : fn + ' x'
    } else if (key === '\\abs(□)') {
      text = '\\left|□\\right|'
      const slot = text.indexOf('□')
      range = [slot, slot + 1]
    }
    if (range && selected && selected !== '□') {
      text = text.slice(0, range[0]) + selected + text.slice(range[1])
      const next = text.indexOf('□')
      range = next < 0 ? undefined : [next, next + 1]
    }
    const [a, b] = range ?? [text.length, text.length]
    if (formula && formula.start === formula.innerStart) {
      const prefix = value.slice(formula.start, start), suffix = value.slice(end, formula.end)
      const caret = 2 + prefix.length
      replace(formula.start, formula.end, '\\(' + prefix + text + suffix + '\\)', [caret + a, caret + b])
    } else if (formula) replace(start, end, text, [a, b])
    else replace(start, end, '\\(' + text + '\\)', [2 + a, 2 + b])
  }

  function edit(action: 'left' | 'right' | 'backspace' | 'clear') {
    const el = input.current
    if (!el) return
    const a = el.selectionStart ?? 0, b = el.selectionEnd ?? a
    const formula = formulaAt(value, a, b)
    if (action === 'clear') {
      if (formula) replace(formula.start, formula.end, '')
      else if (a !== b) replace(a, b, '')
      return
    }
    const prev = a - (Array.from(value.slice(0, a)).pop()?.length ?? 0)
    const next = b + (Array.from(value.slice(b))[0]?.length ?? 0)
    if (action === 'backspace') {
      if (formula && formula.innerStart === formula.innerEnd) replace(formula.start, formula.end, '')
      else if (a !== b || !formula || a > formula.innerStart) replace(a === b ? prev : a, b, '')
      return
    }
    let pos = action === 'left' ? (a === b ? prev : a) : (a === b ? next : b)
    if (formula && a === b && a === formula.innerStart && action === 'left') pos = formula.start
    if (formula && a === b && a === formula.innerEnd && action === 'right') pos = formula.end
    el.focus({ preventScroll: true }); el.setSelectionRange(pos, pos)
  }

  function finish() {
    const el = input.current
    if (el) {
      const formula = formulaAt(value, el.selectionStart ?? 0, el.selectionEnd ?? 0)
      el.focus({ preventScroll: true })
      if (formula) el.setSelectionRange(formula.end, formula.end)
    }
    setOpen(false)
  }

  function nextSlot(e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (e.key !== 'Tab' || e.shiftKey) return
    const el = e.currentTarget, end = el.selectionEnd ?? 0
    const formula = formulaAt(value, el.selectionStart ?? end, end)
    const next = value.indexOf('□', end)
    if (formula && next >= 0 && next < formula.innerEnd) {
      e.preventDefault(); el.setSelectionRange(next, next + 1)
    }
  }

  const field = { ...attributes, id, value, onKeyDown: nextSlot,
    ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => { input.current = el },
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) }
  return <div className={styles.formulaField} onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <div className={styles.fieldHeading}><label htmlFor={id}>{label}</label>
      <button type="button" aria-label={label + '数学键盘'} title="数学键盘" aria-expanded={open}
        onMouseDown={e => e.preventDefault()} onClick={() => {
          if (open) finish()
          else { input.current?.focus({ preventScroll: true }); setOpen(true) }
        }}>⌨ 键盘</button></div>
    {multiline ? <textarea {...field} /> : <input {...field} />}
    {open && <MathKeyboard onInsert={insert} onEdit={edit} onClose={finish} onCommit={finish}
      commitLabel="完成公式输入" clearLabel="清空公式" />}
  </div>
}
