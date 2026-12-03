import { useEffect, useState, type CSSProperties } from 'react'
import type { Mistake, NoteField } from './api'
import { AnnotatedText } from './AnnotatedText'
import { Editor } from './Editor'
import { MathText } from './MathText'
import { Annotations, TitleNotes } from './Notes'
import { readSetting, replaceRoute, returnToList, saveSetting, visitKnowledge, withNotebookOrigin } from './readerRoute'
import { useResource } from '../../api/useResource'
import type { MistakesViewProps } from './view-props'
import ui from '../../ui.module.css'
import styles from './view.module.css'

const narrow = '(max-width: 48rem)'
type Props = { p: MistakesViewProps; item: Mistake }

export function Reader({ p, item }: Props) {
  const [menu, setMenu] = useState(() => !window.matchMedia(narrow).matches)
  const [size, setSize] = useState(() => {
    const last = Number(readSetting(localStorage, 'readerSize'))
    return last >= 14 && last <= 28 ? last : 18
  })
  useEffect(() => {
    const media = window.matchMedia(narrow)
    const resize = () => setMenu(!media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  function font(value: number) {
    setSize(value)
    saveSetting(localStorage, 'readerSize', String(value))
  }
  const filtered = !!(p.pendingOnly || p.query.trim())
  const all = p.route.has('all')
  const choices = all ? p.entries ?? [] : p.mistakes ?? []
  const index = choices.findIndex(row => row.id === item.id)
  function select(id: string) {
    if (p.busy) return
    if (p.editor) p.onCancelEdit()
    if (window.matchMedia(narrow).matches) setMenu(false)
    replaceRoute({ item: id })
  }
  return <section className={styles.notebook} aria-label="错题详情">
    <header className={styles.heading}>
      <div className={styles.row}><button onClick={returnToList}>← 返回错题本</button>
        <button aria-expanded={menu} aria-controls="mistake-menu" onClick={() => setMenu(!menu)}>题目目录</button></div>
      <div className={styles.row} role="group" aria-label="正文字号">
        <button aria-label="减小字号" disabled={size <= 14} onClick={() => font(Math.max(14, size - 2))}>A−</button>
        <span className={ui.muted}>{size} px</span>
        <button aria-label="增大字号" disabled={size >= 28} onClick={() => font(Math.min(28, size + 2))}>A+</button>
        <button onClick={() => font(18)}>恢复默认</button>
      </div>
    </header>
    <div className={menu ? styles.readerWithMenu : styles.reader}>
      {menu && <nav className={styles.directory} id="mistake-menu" aria-label="题目目录">
        <div className={styles.heading}><strong>{all || !filtered ? '全部错题' : '当前筛选'} · {choices.length}</strong>
          {filtered && <button onClick={() => replaceRoute({ all: all ? '' : '1' })}>{all ? '当前筛选' : '查看全部'}</button>}
        </div>
        {choices.map(row => <button key={row.id} className={styles.menuItem} aria-current={row.id === item.id ? 'page' : undefined}
          disabled={p.busy} onClick={() => select(row.id)}>
          <MathText text={row.question} excerpt inline /><small>{row.status === 'pending' ? '待复习' : '已复习'}</small>
        </button>)}
      </nav>}
      <section className={styles.paper} aria-label="当前错题" style={{ '--reading-size': size + 'px' } as CSSProperties}>
        <div className={styles.pager}><button disabled={p.busy || index <= 0} onClick={() => select(choices[index-1].id)}>← 上一题</button>
          <span className={ui.muted}>{index >= 0 ? (index+1) + ' / ' + choices.length : '此题不在当前筛选中'}</span>
          <button disabled={p.busy || index + 1 >= choices.length} onClick={() => select(choices[index+1].id)}>下一题 →</button></div>
        <ReadingCard key={item.id} p={p} item={item} font={size} />
      </section>
    </div>
  </section>
}

function ReadingCard({ p, item, font }: Props & { font: number }) {
  const scratchKey = 'redo.' + item.id
  const [redo, setRedo] = useState(() => readSetting(sessionStorage, scratchKey) !== null)
  const [scratch, setScratch] = useState(() => readSetting(sessionStorage, scratchKey) || '')
  const [answers, setAnswers] = useState(false)
  function startRedo() {
    setRedo(true); setAnswers(false)
    saveSetting(sessionStorage, scratchKey, scratch)
  }
  function keep() {
    setRedo(false); setAnswers(false); setScratch('')
    saveSetting(sessionStorage, scratchKey, null)
  }
  async function remove() {
    if (await p.onDelete(item.id)) {
      saveSetting(sessionStorage, scratchKey, null)
      saveSetting(sessionStorage, 'noteDraft.' + item.id, null)
      returnToList()
    }
  }
  function annotated(field: NoteField) {
    return <div className={styles.readingText}><AnnotatedText field={field} text={item[field]} /></div>
  }
  return <Annotations item={item} api={p.api} redo={redo} answers={answers} font={font}><article className={styles.entry} aria-label="错题正文">
    <div className={styles.row}><span className={ui.muted}>{item.status === 'pending' ? '待复习' : '已复习'}</span>
      <TitleNotes />
    </div>
    {item.knowledgeIds.length > 0 && <RelatedKnowledge api={p.api} ids={item.knowledgeIds} />}
    {p.error && <p role="alert" className={ui.error}>{p.error}</p>}
    {p.editor?.id === item.id && <Editor key={p.editor.key} {...p} />}
    <h2>{redo ? '重做错题' : '题目'}</h2>
    {annotated('question')}
    {redo && <div className={styles.redo}><label>重做草稿<textarea autoFocus value={scratch} onChange={e => {
      setScratch(e.target.value); saveSetting(sessionStorage, scratchKey, e.target.value)
    }} /></label>{scratch && <details><summary>预览重做草稿</summary><div className={styles.readingText}><MathText text={scratch} /></div></details>}</div>}
    <button className={styles.solutionToggle} aria-expanded={answers} onClick={() => setAnswers(!answers)}>
      {answers ? '收起解法' : (redo ? '查看解法' : '查看错因与解法')}</button>
    {answers && <>{item.reason && <><h2>错因</h2>{annotated('reason')}</>}<h2>正确解法</h2>{annotated('solution')}</>}
    <fieldset className={styles.actions} disabled={p.busy || !!p.editor}>
      {redo ? <><button onClick={keep}>保留此题</button>{answers && <button className={styles.danger} onClick={remove}>已重做，删除</button>}</> : <>
        <button onClick={() => p.onSetReviewed(item.id, item.status !== 'reviewed')}>{item.status === 'reviewed' ? '改回待复习' : '标为已复习'}</button>
        <button onClick={() => p.onStartEdit(item.id)}>编辑</button>
        <button onClick={startRedo}>重做后再删除</button>
        <button className={styles.danger} onClick={remove}>直接删除</button></>}
    </fieldset>
  </article></Annotations>
}

function RelatedKnowledge({ api, ids }: { api: MistakesViewProps['api']; ids: number[] }) {
  const { data, error } = useResource(api.knowledgeOptions)
  const selected = data?.filter(option => ids.includes(option.id))
  return <div className={styles.row} aria-label="關聯知識">
    <span className={ui.muted}>關聯知識</span>
    {error && <span role="alert" className={ui.error}>{error}</span>}
    {!data && !error && <span role="status">正在載入…</span>}
    {selected?.map(({ id, title, frontendLinkId }) => frontendLinkId
      ? <a key={id} className={styles.topic}
        href={withNotebookOrigin('#knowledge?' + new URLSearchParams({ knowledge: frontendLinkId }))}
        onClick={visitKnowledge}>{title} ↗</a>
      : <span key={id}>{title}</span>)}
  </div>
}
