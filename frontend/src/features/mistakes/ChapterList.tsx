import type { Mistake } from './api'
import { MathText } from './MathText'
import { openReader, readerLink } from './readerRoute'
import styles from './shelf.module.css'

export function ChapterList({ items, cancelEdit }: { items: Mistake[]; cancelEdit: () => void }) {
  return <ul className={styles.questions}>
    {items.map(item => <li key={item.id}>
      <a className={styles.question} href={readerLink({ item: item.id, all: '' })} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        cancelEdit()
        openReader(item.id)
      }}>
        <span className={styles.questionTitle}><MathText text={item.question} excerpt inline /></span>
        <span className={styles.questionStatus} data-status={item.status}>
          {item.status === 'reviewed' ? '已复习' : '待复习'}
        </span>
        <span className={styles.questionArrow} aria-hidden="true">↗</span>
      </a>
    </li>)}
  </ul>
}
