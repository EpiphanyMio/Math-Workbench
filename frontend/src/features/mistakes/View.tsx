import { useLayoutEffect } from 'react'
import ui from '../../ui.module.css'
import styles from './view.module.css'
import { TopicOptions } from './TopicOptions'
import { ChapterList } from './ChapterList'
import { Reader } from './Reader'
import { Editor } from './Editor'
import { replaceRoute, returnToList } from './readerRoute'
import type { MistakesViewProps } from './view-props'

export function MistakesView(p: MistakesViewProps) {
  const id = p.route.get('item')
  const current = p.entries?.find(item => item.id === id)
  const loaded = !!p.entries
  const tree = p.route.get('view') === 'tree'
  const filtered = Boolean(p.query.trim() || p.tagFilter || p.topicFilter || p.pendingOnly)
  const filterKey = JSON.stringify([p.query, p.tagFilter, p.topicFilter, p.pendingOnly])
  useLayoutEffect(() => {
    if (!loaded) return
    window.scrollTo(0, id ? 0 : window.history.state?.notebookScroll ?? 0)
  }, [id, loaded])
  if (current) return <Reader p={p} item={current} />
  if (id && loaded) return <section className={styles.notebook}><h1>找不到这道错题</h1>
    <button onClick={returnToList}>返回错题本</button></section>
  return <section className={styles.notebook} aria-labelledby="mistakes-title">
    <header className={styles.heading}><h1 id="mistakes-title">错题本</h1>
      <button className={styles.primary} disabled={!loaded || p.busy || !!p.editor} onClick={() => p.onStartEdit()}>新增错题</button></header>
    <div className={styles.searchBar} role="search" aria-label="搜索错题">
      <label>搜索错题<input type="search" value={p.query} placeholder="输入题目、错因、标签或知识点关键词"
        onChange={event => replaceRoute({ q: event.target.value })} /></label>
      <button aria-pressed={tree} onClick={() => replaceRoute({ view: tree ? '' : 'tree' })}>
        {tree ? '切换到列表' : '显示树状图'}</button>
    </div>
    {p.error && <p className={ui.error} role="alert">{p.error} {!p.entries && <button onClick={p.onRetryLoad}>重新加载</button>}</p>}
    {p.editor && !p.editor.id && <Editor key={p.editor.key} {...p} />}
    <div className={styles.filters}>
      <label>按标签筛选<select value={p.tagFilter} onChange={e => p.onTagFilter(e.target.value)}>
        <option value="">全部标签</option>{p.tags.map(tag => <option key={tag}>{tag}</option>)}</select></label>
      <label>按知识点筛选<select value={p.topicFilter} onChange={e => p.onTopicFilter(e.target.value)}>
        <option value="">全部知识点</option><TopicOptions notebook={p} /></select></label>
      <label className={styles.check}><input type="checkbox" checked={p.pendingOnly} onChange={e => p.onPendingOnly(e.target.checked)} />只看待复习</label>
      {filtered && <button onClick={() => replaceRoute({ q: '', tag: '', topic: '', pending: '' })}>清除筛选</button>}
      {p.mistakes && <span className={ui.muted}>{p.mistakes.length} 道题</span>}
    </div>
    {p.loading && <p role="status">正在加载错题…</p>}
    {p.mistakes?.length === 0 && <p>{filtered ? '没有找到符合条件的错题。' : '暂无错题。'}</p>}
    {!!p.groups.length && <ChapterList key={filterKey} filterKey={filterKey} groups={p.groups} tree={tree}
      searching={!!p.query.trim()} cancelEdit={p.onCancelEdit} />}
  </section>
}
