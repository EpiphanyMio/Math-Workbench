import type { ReactNode } from 'react'
import Markdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import ui from '../../ui.module.css'
import { MathText } from '../mistakes/MathText'
import type { Mistake } from '../mistakes/api'
import type { Section, SectionNote, Theorem } from './api'
import type { KnowledgeViewProps } from './view-props'
import styles from './view.module.css'

export function KnowledgeView({ chapters, error, loading, selectedSectionId, onSelectSection, children }: KnowledgeViewProps) {
  return (
    <section aria-labelledby="knowledge-title">
      <h1 id="knowledge-title" className={ui.title}>知识导航</h1>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {loading && <p role="status">正在加载章节…</p>}
      {chapters?.length === 0 && <p>暂无章节。</p>}
      {chapters && chapters.length > 0 && (
        <div className={styles.layout}>
          <nav className={styles.catalog} aria-label="教材目录">
            {chapters.map(chapter => (
              <details className={ui.disclosure} key={chapter.id}
                open={chapter.sections.some(section => section.id === selectedSectionId)}>
                <summary>{chapter.number && `第 ${chapter.number} 章 `}{chapter.title}</summary>
                {chapter.sections.length === 0 && <p className={ui.muted}>暂无小节。</p>}
                <ul className={styles.sections}>
                  {chapter.sections.map(section => (
                    <li key={section.id}>
                      <button type="button" className={styles.sectionButton}
                        aria-current={section.id === selectedSectionId ? 'true' : undefined}
                        onClick={() => onSelectSection(section.id)}>
                        {section.number && `第 ${section.number} 节 `}<MathText text={section.title} />
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </nav>
          {children ?? <p className={ui.muted}>暂无可查看的小节。</p>}
        </div>
      )}
    </section>
  )
}

export function SectionView({ section, error, loading, hasTheorems, notes, children }: {
  section: Section
  error?: string
  loading: boolean
  hasTheorems: boolean
  notes: SectionNote[]
  children: ReactNode
}) {
  return (
    <section className={`${ui.panel} ${styles.detail}`} aria-labelledby="knowledge-section-title">
      <h2 id="knowledge-section-title"><MathText text={section.title} /></h2>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {loading && <p role="status">正在加载小节内容…</p>}
      {hasTheorems && <h3>重点定理</h3>}
      {children}
      {notes.length > 0 && (
        <details className={`${ui.disclosure} ${styles.notes}`} open={!hasTheorems}>
          <summary>本节笔记</summary>
          {notes.map(note => (
            <div className={styles.note} key={note.topicId}>
              <h4><MathText text={note.title} /></h4>
              <MarkdownContent text={note.contentMarkdown} />
            </div>
          ))}
        </details>
      )}
      {!loading && !error && !hasTheorems && notes.length === 0 && (
        <p className={ui.muted}>本节暂无定理或笔记。</p>
      )}
    </section>
  )
}

function MarkdownContent({ text }: { text: string }) {
  return (
    <div className={styles.markdown}>
      <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} skipHtml>
        {text}
      </Markdown>
    </div>
  )
}

export function TheoremView({ theorem, showMistakes, onToggleMistakes, children }: {
  theorem: Theorem
  showMistakes: boolean
  onToggleMistakes: () => void
  children: ReactNode
}) {
  const mistakesId = `related-${theorem.topicId}`

  return (
    <article className={styles.theorem}>
      <h4><MathText text={theorem.title} /></h4>
      {theorem.contentMarkdown
        ? <MarkdownContent text={theorem.contentMarkdown} />
        : <p className={ui.muted}>内容待补充。</p>}
      <button type="button" className={styles.mistakesButton} aria-expanded={showMistakes}
        aria-controls={mistakesId} onClick={onToggleMistakes}>
        {showMistakes ? '收起相关错题' : '查看相关错题'}
      </button>
      <div id={mistakesId} hidden={!showMistakes}>{children}</div>
    </article>
  )
}

export function RelatedMistakesView({ mistakes, error, loading }: {
  mistakes?: Mistake[]
  error?: string
  loading: boolean
}) {
  return (
    <div className={styles.mistakes}>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {loading && <p role="status">正在加载错题…</p>}
      {mistakes?.length === 0 && <p className={ui.muted}>暂无关联错题。</p>}
      {mistakes?.map(mistake => (
        <details className={ui.disclosure} key={mistake.id}>
          <summary><MathText text={mistake.title} /></summary>
          <dl className={styles.mistakeFields}>
            <dt>题目</dt><dd><MathText text={mistake.question} /></dd>
            {mistake.reason && <><dt>错因</dt><dd><MathText text={mistake.reason} /></dd></>}
            <dt>正确解法</dt><dd><MathText text={mistake.solution} /></dd>
          </dl>
        </details>
      ))}
    </div>
  )
}
