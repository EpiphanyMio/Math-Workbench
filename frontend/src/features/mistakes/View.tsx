import { useLayoutEffect } from 'react'
import ui from '../../ui.module.css'
import styles from './view.module.css'
import shelf from './shelf.module.css'
import { ChapterList } from './ChapterList'
import { Reader } from './Reader'
import { Editor } from './Editor'
import { replaceRoute, returnToList } from './readerRoute'
import type { MistakesViewProps } from './view-props'

export function MistakesView(p: MistakesViewProps) {
  const id = p.route.get('item')
  const current = p.entries?.find(item => item.id === id)
  const loaded = !!p.entries
  const filtered = Boolean(p.query.trim() || p.pendingOnly)
  useLayoutEffect(() => {
    if (!loaded) return
    window.scrollTo(0, id ? 0 : window.history.state?.notebookScroll ?? 0)
  }, [id, loaded])
  if (current) return <Reader p={p} item={current} />
  if (id && loaded) return <section className={styles.notebook}><h1>找不到这道错题</h1>
    <button onClick={returnToList}>返回错题本</button></section>
  return <section className={styles.notebook + ' ' + shelf.shelf} aria-labelledby="mistakes-title">
    <header className={shelf.hero}>
      <div className={shelf.heroText}>
        <h1 id="mistakes-title">错题本</h1>
        <button type="button" className={shelf.newMistake} disabled={!loaded || p.busy || !!p.editor}
          onClick={() => p.onStartEdit()}><span aria-hidden="true">＋</span> 新增错题</button>
      </div>
    </header>

    {p.error && <p className={ui.error} role="alert">{p.error} {!p.entries && <button onClick={p.onRetryLoad}>重新加载</button>}</p>}
    {p.editor && !p.editor.id && <Editor key={p.editor.key} {...p} />}

    <div className={shelf.controls}>
      <div className={shelf.search} role="search" aria-label="搜索错题">
        <span aria-hidden="true" className={shelf.searchIcon} />
        <input type="search" aria-label="搜索错题" value={p.query} placeholder="搜索题目、错因或解法"
          onChange={event => replaceRoute({ q: event.target.value })} />
      </div>
      <div className={shelf.filters}>
        <label className={shelf.check}><input type="checkbox" checked={p.pendingOnly}
          onChange={e => p.onPendingOnly(e.target.checked)} />只看待复习</label>
        {filtered && <button type="button" className={shelf.clear}
          onClick={() => replaceRoute({ q: '', pending: '' })}>清除筛选</button>}
      </div>
    </div>

    <section className={shelf.catalogue} aria-labelledby="mistake-catalogue-title">
      <header className={shelf.catalogueHeading}>
        <div className={shelf.catalogueTitle}>
          <h2 id="mistake-catalogue-title">错题列表</h2>
          {p.mistakes && <span aria-live="polite">{p.mistakes.length} 道题</span>}
        </div>
      </header>
      {p.loading && <p className={shelf.empty} role="status">正在加载错题…</p>}
      {p.mistakes?.length === 0 && <p className={shelf.empty}>{filtered ? '没有找到符合条件的错题。' : '暂无错题。'}</p>}
      {!!p.mistakes?.length && <div className={shelf.chapterList}><div className={shelf.chapter}>
        <ChapterList items={p.mistakes} cancelEdit={p.onCancelEdit} />
      </div></div>}
    </section>
  </section>
}
