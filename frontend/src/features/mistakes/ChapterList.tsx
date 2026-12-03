import { useState } from 'react'
import type { Mistake } from './api'
import type { ChapterGroup, SectionGroup } from './chapterIndex'
import { MistakeTitle } from './MistakeTitle'
import { openReader, readerLink } from './readerRoute'
import styles from './shelf.module.css'

type Props = {
  groups: ChapterGroup[]; tree: boolean; filtered: boolean; filterKey: string; cancelEdit: () => void
}

function GroupCaption({ group, level }: { group: SectionGroup; level: '章' | '节' }) {
  const prefix = group.number ? '第' + group.number + level : ''
  const title = prefix ? group.title.slice(prefix.length).trim() : group.title
  return <>
    <span className={styles.groupCaption}>
      {prefix && <span className={styles.groupNumber}>{prefix}</span>}{' '}
      <span>{title}</span>
    </span>
    <span className={styles.groupCount}>{group.items.length} 道</span>
  </>
}

export function ChapterList({ groups, tree, filtered, filterKey, cancelEdit }: Props) {
  const [toggled, setToggled] = useState<Record<string, boolean>>(() => {
    const saved = window.history.state?.notebookTree
    return saved?.key === filterKey ? saved.toggled : {}
  })

  function toggle(id: string, open: boolean) {
    const next = { ...toggled, [id]: !open }
    setToggled(next)
    window.history.replaceState({ ...window.history.state, notebookTree: { key: filterKey, toggled: next } }, '')
  }

  function links(items: Mistake[]) {
    return <ul className={styles.questions}>
      {items.map(item => <li key={item.id}>
        <a className={styles.question} href={readerLink({ item: item.id, all: '' })} onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          cancelEdit()
          openReader(item.id)
        }}>
          <span className={styles.questionTitle}><MistakeTitle {...item} /></span>
          <span className={styles.questionStatus} data-status={item.status}>
            {item.status === 'reviewed' ? '已复习' : '待复习'}
          </span>
          <span className={styles.questionArrow} aria-hidden="true">↗</span>
        </a>
      </li>)}
    </ul>
  }

  if (!tree) return <div className={styles.chapterList} aria-label="章节列表">
    {groups.map(chapter => <section key={chapter.id} className={styles.chapter} aria-label={chapter.title}>
      <h3 className={styles.chapterHeading}><GroupCaption group={chapter} level="章" /></h3>
      {links(chapter.items)}
    </section>)}
  </div>

  return <nav className={styles.chapterTree} aria-label="错题章节树"><ul className={styles.chapters}>
    {groups.map((chapter, chapterIndex) => {
      const chapterOpen = toggled[chapter.id] ?? (filtered || chapterIndex === 0)
      const chapterBody = 'mistake-chapter-' + chapter.id
      return <li key={chapter.id} className={styles.chapterNode}>
        <h3 className={styles.chapterHeading}>
          <button type="button" className={styles.branch} aria-expanded={chapterOpen}
            aria-controls={chapterBody} onClick={() => toggle(chapter.id, chapterOpen)}>
            <span className={styles.branchIndicator} aria-hidden="true" />
            <GroupCaption group={chapter} level="章" />
          </button>
        </h3>
        <div id={chapterBody} hidden={!chapterOpen} className={styles.chapterBody}>
          {chapter.sections.length ? <ul className={styles.sections}>
            {chapter.sections.map((section, sectionIndex) => {
              const key = chapter.id + '/' + section.id
              const open = toggled[key] ?? (filtered || sectionIndex === 0)
              const body = chapterBody + '-' + section.id
              return <li key={section.id} className={styles.sectionNode}>
                <h4 className={styles.sectionHeading}>
                  <button type="button" className={styles.branch} aria-expanded={open}
                    aria-controls={body} onClick={() => toggle(key, open)}>
                    <span className={styles.branchIndicator} aria-hidden="true" />
                    <GroupCaption group={section} level="节" />
                  </button>
                </h4>
                <div id={body} hidden={!open}>{links(section.items)}</div>
              </li>
            })}
          </ul> : links(chapter.items)}
        </div>
      </li>
    })}
  </ul></nav>
}
