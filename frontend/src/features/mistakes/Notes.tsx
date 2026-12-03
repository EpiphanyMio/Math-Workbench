import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Anchor, Mistake, MistakesApi, Note } from './api'
import { locate, selectedPassage } from './noteSelection'
import { NotePopover, type PopupTarget } from './NotePopover'
import { FormulaField } from './FormulaField'
import { MathText } from './MathText'
import { readSetting, saveSetting } from './readerRoute'
import ui from '../../ui.module.css'
import styles from './view.module.css'

const labels = { question: '题目', reason: '错因', solution: '解法' }

function useNotes(api: MistakesApi, id: string) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)
  const key = 'noteDraft.' + id
  const [draft, setDraft] = useState<Note | null>(() => {
    try { return JSON.parse(readSetting(sessionStorage, key) || 'null') } catch { return null }
  })
  function edit(note: Note | null) {
    setDraft(note)
    saveSetting(sessionStorage, key, note ? JSON.stringify(note) : null)
  }
  useEffect(() => {
    const abort = new AbortController()
    setError('')
    api.notes(id, abort.signal).then(items => {
      if (!abort.signal.aborted) setNotes(items)
    }).catch(cause => { if (!abort.signal.aborted) setError(String(cause.message || cause)) })
    return () => abort.abort()
  }, [api, id, attempt])

  async function change(note: Note, deleting: boolean) {
    if (lock.current || !notes) return
    lock.current = true
    setSaving(true)
    setError('')
    try {
      if (deleting) {
        await api.deleteNote(id, note.id)
        setNotes(items => items!.filter(item => item.id !== note.id))
      } else {
        const saved = await api.saveNote(id, { ...note, body: note.body.trim() })
        setNotes(items => items!.some(item => item.id === saved.id)
          ? items!.map(item => item.id === saved.id ? saved : item) : [...items!, saved])
      }
      if (!deleting || draft?.id === note.id) edit(null)
      return true
    } catch (cause) { setError(cause instanceof Error ? cause.message : '批注保存失败，请重试。') }
    finally { lock.current = false; setSaving(false) }
  }
  return { notes, error, saving, draft, edit, change, retry: () => setAttempt(n => n + 1),
    start: (anchor: Anchor | null) => edit({ id: crypto.randomUUID(), anchor, body: '' }) }
}

type Popup =
  | { mode: 'select'; target: PopupTarget; anchor: Anchor | null }
  | { mode: 'view'; target: HTMLElement; id: string }
  | { mode: 'edit'; target: PopupTarget }

type Marker = { note: Note; number: number; end: number }
type Controls = {
  markers: Marker[]; activeId?: string
  select: (anchor: Anchor, el: HTMLElement) => void
  open: (id: string, el: HTMLElement) => void
  whole: (el: HTMLElement) => void
  pending: boolean; redo: boolean; show: boolean; toggle: () => void
}
const Context = createContext<Controls | null>(null)

export function useAnnotationControls() {
  const value = useContext(Context)
  if (!value) throw new Error('Annotation controls require a notebook entry.')
  return value
}

export function NoteMarker({ marker }: { marker: Marker }) {
  const controls = useAnnotationControls()
  const label = '批注 ' + marker.number
  return <sup className={styles.noteSup}><button type="button" className={styles.noteMarker}
    data-note-trigger="" aria-label={label} title={label} aria-haspopup="dialog"
    aria-expanded={controls.activeId === marker.note.id}
    onClick={e => controls.open(marker.note.id, e.currentTarget)}>[{marker.number}]</button></sup>
}

export function TitleNotes() {
  const controls = useAnnotationControls()
  return <>{controls.markers.filter(marker => marker.end < 0).map(marker => <NoteMarker key={marker.note.id} marker={marker} />)}
    <sup className={styles.noteSup}>
      <button data-note-trigger="" type="button" className={styles.noteMarker}
        aria-label={controls.pending ? '继续批注草稿' : '添加整题笔记'} title={controls.pending ? '继续批注草稿' : '添加整题笔记'}
        onClick={e => controls.whole(e.currentTarget)}>{controls.pending ? '[✎]' : '[+]'}</button>
      {controls.redo && <button className={styles.noteMarker} type="button" title="切换批注编号" aria-label="显示批注编号"
        aria-pressed={controls.show} onClick={controls.toggle}>[注]</button>}
    </sup></>
}

type Props = { item: Mistake; api: MistakesApi; redo: boolean; answers: boolean; font: number; children: ReactNode }

export function Annotations({ item, api, redo, answers, font, children }: Props) {
  const state = useNotes(api, item.id)
  const root = useRef<HTMLDivElement>(null)
  const [popup, setPopup] = useState<Popup | null>(null)
  const [redoNumbers, setRedoNumbers] = useState(false)
  const show = !redo || redoNumbers
  const markers: Marker[] = (state.notes ?? []).map((note, i) => {
    const a = note.anchor
    const start = a ? locate(item[a.field], a) : -1
    return { note, number: i + 1, end: a && start >= 0 ? start + a.quote.length : -1 }
  }).filter(({ note }) => show && (!note.anchor || note.anchor.field === 'question' || answers))
  const active = popup?.mode === 'view' ? markers.find(m => m.note.id === popup.id) : undefined
  const draft = state.draft
  const draftVisible = !!draft && (!draft.anchor || draft.anchor.field === 'question' || answers)
  const pending = draft !== null && draft.body.trim().length > 0 && !state.notes?.some(note => note.id === draft.id && note.body === draft.body)
  const conflict = popup?.mode === 'select' && pending &&
    (draft?.anchor?.field !== popup.anchor?.field || draft?.anchor?.start !== popup.anchor?.start || draft?.anchor?.quote !== popup.anchor?.quote)

  useEffect(() => { setPopup(null); setRedoNumbers(false) }, [redo])
  useEffect(() => { setPopup(null) }, [answers])
  useEffect(() => {
    function capture() {
      if (!root.current) return
      const passage = selectedPassage(root.current, item)
      setPopup(current => {
        if (current?.mode === 'edit') return current
        if (passage) return { mode: 'select', ...passage }
        return current?.mode === 'select' && current.target instanceof Range ? null : current
      })
    }
    function outside(e: PointerEvent) {
      if (!(e.target instanceof Element) || e.target.closest('[data-note-popover],[data-note-trigger]')) return
      setPopup(null)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        window.getSelection()?.removeAllRanges()
        setPopup(null)
      }
    }
    document.addEventListener('selectionchange', capture)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('selectionchange', capture)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [item])

  function start(anchor: Anchor | null, target: PopupTarget, resume = false) {
    if (!resume) state.start(anchor)
    if (redo) setRedoNumbers(true)
    setPopup({ mode: 'edit', target })
    window.getSelection()?.removeAllRanges()
  }
  function close() {
    if (popup?.target instanceof HTMLElement && popup.target.isConnected) popup.target.focus({ preventScroll: true })
    setPopup(null)
  }
  const controls: Controls = {
    markers, activeId: active?.note.id, pending: pending && draftVisible, redo, show,
    open: (id, target) => setPopup(current => current?.mode === 'view' && current.id === id ? null : { mode: 'view', id, target }),
    select: (anchor, target) => setPopup({ mode: 'select', anchor, target }),
    whole: target => {
      if (pending && !draftVisible) setPopup({ mode: 'select', anchor: null, target })
      else start(null, target, pending && draftVisible)
    },
    toggle: () => { setRedoNumbers(!redoNumbers); setPopup(null) },
  }
  return <Context.Provider value={controls}><div ref={root}>{children}</div>
    {state.error && <p role="alert" className={ui.error}>{state.error} {!state.notes && <button onClick={state.retry}>重试</button>}</p>}
    {popup?.mode === 'select' && <NotePopover compact label="选区操作" target={popup.target} font={font} close={close}>
      <button type="button" disabled={!state.notes || state.saving}
        onPointerDown={e => e.preventDefault()}
        onClick={() => start(popup.anchor, popup.target, !conflict && pending)}>
        {conflict ? '放弃旧草稿并添加批注' : '添加批注'}</button>
    </NotePopover>}
    {active && popup?.mode === 'view' && <NotePopover compact={false} focusOnOpen label={'批注 ' + active.number} target={popup.target} font={font} close={close}>
      <div className={styles.noteHead}><strong>批注 [{active.number}]</strong><button aria-label="关闭批注" onClick={close}>×</button></div>
      {active.end < 0 && active.note.anchor && <blockquote>原文已修改 · <MathText text={active.note.anchor.quote} /></blockquote>}
      <p className={styles.noteBody}><MathText text={active.note.body} /></p>
      <div className={styles.noteActions}><button disabled={state.saving || (pending && draft?.id !== active.note.id)}
        onClick={() => { state.edit(draft?.id === active.note.id ? draft : active.note); setPopup({ mode: 'edit', target: popup.target }) }}>编辑批注</button>
        <button disabled={state.saving} onClick={async () => { if (await state.change(active.note, true)) close() }}>删除批注</button></div>
    </NotePopover>}
    {popup?.mode === 'edit' && draft && draftVisible && <NotePopover compact={false} label="编辑批注" target={popup.target} font={font} close={close}>
      <form onSubmit={async event => { event.preventDefault(); if (await state.change(draft, false)) close() }}>
        <fieldset disabled={state.saving}>
          <div className={styles.noteHead}><strong>{draft.anchor ? labels[draft.anchor.field] + '批注' : '整题笔记'}</strong>
            <button type="button" aria-label="收起草稿" onClick={close}>×</button></div>
          {draft.anchor && <blockquote><MathText text={draft.anchor.quote} /></blockquote>}
          <FormulaField label="批注内容" multiline autoFocus required value={draft.body} onChange={body => state.edit({ ...draft, body })} />
          {draft.body.trim() && <details><summary>预览批注</summary><MathText text={draft.body} /></details>}
          <div className={styles.noteActions}><button className={styles.primary} disabled={!draft.body.trim() || !state.notes}>保存批注</button>
            <button type="button" onClick={() => { state.edit(null); close() }}>取消</button></div>
        </fieldset>
      </form>
    </NotePopover>}
  </Context.Provider>
}
