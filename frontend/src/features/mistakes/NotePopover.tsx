import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import styles from './view.module.css'

export type PopupTarget = Range | HTMLElement

type Props = {
  target: PopupTarget; compact: boolean; focusOnOpen?: boolean; label: string; font: number
  close: () => void; children: ReactNode
}

export function NotePopover({ target, compact, focusOnOpen, label, font, close, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    function place() {
      if (!el) return
      const rect = target.getBoundingClientRect()
      const viewport = window.visualViewport
      const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0
      const right = left + (viewport?.width ?? window.innerWidth)
      const bottom = top + (viewport?.height ?? window.innerHeight)
      const pad = 8, gap = 6
      el.style.maxHeight = Math.max(60, bottom - top - 2 * pad) + 'px'
      const w = el.offsetWidth, h = el.offsetHeight
      const x = Math.max(left + pad, Math.min(right - w - pad, rect.left + rect.width / 2 - w / 2))
      const above = rect.top - gap - h, below = rect.bottom + gap
      const y = (compact && above >= top + pad) || (below + h > bottom - pad && above >= top + pad) ? above : below
      el.style.left = x + 'px'
      el.style.top = Math.max(top + pad, Math.min(y, bottom - h - pad)) + 'px'
    }
    place()
    if (focusOnOpen) el.focus({ preventScroll: true })
    const observer = new ResizeObserver(place)
    observer.observe(el)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
    }
  }, [target, compact, focusOnOpen])
  return createPortal(<div ref={box} tabIndex={compact ? undefined : -1} data-note-popover="" role={compact ? 'group' : 'dialog'} aria-label={label}
    className={styles.notebook + ' ' + (compact ? styles.notePrompt : styles.notePopover)}
    style={{ '--reading-size': font + 'px' } as CSSProperties}
    onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
    {children}
  </div>, document.body)
}
