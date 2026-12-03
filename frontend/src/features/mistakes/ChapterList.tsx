import { useState, type ReactNode } from 'react'
import type { Mistake } from './api'
import type { ChapterGroup } from './chapterIndex'
import { MistakeTitle } from './MistakeTitle'
import { openReader, readerLink } from './readerRoute'
import ui from '../../ui.module.css'
import styles from './view.module.css'

type Props = {
  groups: ChapterGroup[]; tree: boolean; searching: boolean; filterKey: string; cancelEdit: () => void
}

export function ChapterList({ groups, tree, searching, filterKey, cancelEdit }: Props) {
  const [toggled, setToggled] = useState<Record<string, boolean>>(() => {
    const saved = window.history.state?.notebookTree
    return saved?.key === filterKey ? saved.toggled : {}
  })
  function links(items: Mistake[]) {
    return <ul className={tree ? undefined : styles.chapterItems}>{items.map(item =>
      <li key={item.id}><a className={tree ? styles.leafLink : styles.listLink} href={readerLink({ item: item.id, all: '' })}
        onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault(); cancelEdit(); openReader(item.id)
        }}><span><MistakeTitle {...item} /> <span className={ui.muted}>· {item.status === 'reviewed' ? '已复习' : '待复习'}</span></span>
        {!tree && <span aria-hidden="true">›</span>}</a></li>)}</ul>
  }
  function branch(id: string, title: string, count: number, expanded: boolean, children: ReactNode) {
    const open = toggled[id] ?? expanded
    return <details open={open}><summary onClick={event => {
      event.preventDefault()
      const next = { ...toggled, [id]: !open }
      setToggled(next)
      window.history.replaceState({ ...window.history.state, notebookTree: { key: filterKey, toggled: next } }, '')
    }}>{title} <small>{count} 道</small></summary>{children}</details>
  }
  if (!tree) return <div aria-label="章节列表">{groups.map(chapter =>
    <section key={chapter.id} className={styles.chapter} aria-label={chapter.title}>
      <h2>{chapter.title} <small>{chapter.items.length} 道</small></h2>
      {links(chapter.items)}
    </section>)}</div>
  return <nav className={styles.chapterTree} aria-label="错题章节树"><ul>{groups.map(chapter => <li key={chapter.id}>
    {branch(chapter.id, chapter.title, chapter.items.length, true, chapter.sections.length
      ? <ul>{chapter.sections.map(section => <li key={section.id}>
        {branch(chapter.id + '/' + section.id, section.title, section.items.length, searching, links(section.items))}
      </li>)}</ul> : links(chapter.items))}
  </li>)}</ul></nav>
}
