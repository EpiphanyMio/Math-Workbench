import { Fragment } from 'react'
import { MathText, splitMath } from './MathText'
import { NoteMarker, useAnnotationControls } from './Notes'
import type { NoteField } from './api'
import styles from './view.module.css'

export function AnnotatedText({ field, text }: { field: NoteField; text: string }) {
  const controls = useAnnotationControls()
  const markers = controls.markers.filter(m => m.note.anchor?.field === field && m.end >= 0)
  const after = (end: number) => markers.filter(m => m.end === end).map(m => <NoteMarker key={m.note.id} marker={m} />)
  let offset = 0
  return <span data-note-field={field} style={{ whiteSpace: 'pre-wrap' }}>{splitMath(text).map(part => {
    const start = offset
    const end = offset += part.raw.length
    if (part.display !== undefined) {
      const select = (el: HTMLElement) => controls.select({ field, start, quote: part.raw }, el)
      const numbers = after(end)
      const formula = <span data-at={start} data-end={end} data-atomic="formula" role="button" tabIndex={0}
        title="选中公式以添加批注" className={styles.selectFormula}
        onClick={e => { if (window.getSelection()?.isCollapsed) select(e.currentTarget) }}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(e.currentTarget) } }}>
        <MathText text={part.raw} /></span>
      return part.display && numbers.length
        ? <span key={start} className={styles.equationNote}>{formula}<span>{numbers}</span></span>
        : <Fragment key={start}>{formula}{numbers}</Fragment>
    }
    const cuts = new Set([start, end])
    for (const marker of markers) {
      if (marker.end > start && marker.end < end) cuts.add(marker.end)
    }
    for (const match of part.raw.matchAll(/\\\$/g)) {
      cuts.add(start + match.index!); cuts.add(start + match.index! + 2)
    }
    const points = [...cuts].sort((a, b) => a - b)
    return points.slice(1).map((b, i) => {
      const a = points[i], raw = text.slice(a, b)
      return <Fragment key={a}><span data-at={a} data-end={b} data-atomic={raw === '\\$' ? 'escape' : undefined}>
        {raw === '\\$' ? '$' : raw}</span>{after(b)}</Fragment>
    })
  })}</span>
}
