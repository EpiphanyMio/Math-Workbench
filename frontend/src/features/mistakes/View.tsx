import ui from '../../ui.module.css'
import styles from './view.module.css'
import { knowledgeLink } from '../knowledge/api'
import type { MistakesViewProps } from './view-props'

function Editor(p: MistakesViewProps) {
  if (!p.editor) return null
  const { id, draft } = p.editor
  const names = new Map(p.topics.map(t => [t.id, t.title]))
  const suggestions = p.suggestions.filter(t => !draft.topicIds.includes(t.id))
  return <form className={styles.editor} onSubmit={event => { event.preventDefault(); void p.onSave() }}>
    <fieldset disabled={p.busy}>
      <legend>{id ? '编辑错题' : '新增错题'}</legend>
      <label>题目（必填）<textarea required value={draft.question} onChange={e => p.onDraftChange({ question: e.target.value })} /></label>
      <label>正确解法（必填）<textarea required value={draft.solution} onChange={e => p.onDraftChange({ solution: e.target.value })} /></label>
      <label>错因<input value={draft.reason} onChange={e => p.onDraftChange({ reason: e.target.value })} /></label>
      <label>标题<input placeholder="默认取题目首行" value={draft.title} onChange={e => p.onDraftChange({ title: e.target.value })} /></label>
      <label>分类标签<input placeholder="例如：漏看条件，计算失误（多个用逗号分隔）"
        defaultValue={draft.tags.join('，')} onChange={e => p.onDraftChange({
          tags: [...new Set(e.target.value.split(/[,，、]/).map(tag => tag.trim()).filter(Boolean))],
        })} /></label>
      <label>关联知识点<select value="" onChange={e => { if (e.target.value) p.onSetTopics([...draft.topicIds, e.target.value]) }}>
        <option value="">选择教材条目</option>{p.topics.filter(t => !draft.topicIds.includes(t.id))
          .map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select></label>
      {draft.topicIds.length > 0 && <div className={styles.row} aria-label="已选知识点">{draft.topicIds.map(topic =>
        <button key={topic} type="button" className={styles.chip} aria-label={'移除' + (names.get(topic) ?? topic)}
          onClick={() => p.onSetTopics(draft.topicIds.filter(id => id !== topic))}>{names.get(topic) ?? topic} ×</button>)}</div>}
      {suggestions.length > 0 && <div className={styles.row}><span>推荐知识点</span>{suggestions.map(t =>
        <button className={styles.chip} type="button" key={t.id} onClick={() => p.onSetTopics([...draft.topicIds, t.id])}>＋ {t.title}</button>)}
        {suggestions.length > 1 && <button type="button" onClick={p.onAcceptSuggestions}>全部接受</button>}</div>}
      <details><summary>预览数学公式</summary><p><p.MathText text={draft.question} /></p><p><p.MathText text={draft.solution} /></p></details>
      <div className={styles.row}><button className={styles.primary} type="submit">保存错题</button>
        <button type="button" onClick={p.onCancelEdit}>取消</button></div>
    </fieldset>
  </form>
}

export function MistakesView(p: MistakesViewProps) {
  const names = new Map(p.topics.map(t => [t.id, t.title]))
  const redo = p.redo
  return <section className={styles.notebook} aria-labelledby="mistakes-title">
    <header className={styles.heading}><h1 id="mistakes-title">错题本</h1>
      <button className={styles.primary} disabled={p.loading || p.busy || !!p.editor || !!redo} onClick={() => p.onStartEdit()}>新增错题</button></header>
    {p.error && <p className={ui.error} role="alert">{p.error} {!p.mistakes && <button onClick={p.onRetryLoad}>重新加载</button>}</p>}
    {p.editor && <Editor key={p.editor.key} {...p} />}
    {redo && p.redoMistake && <section className={styles.editor} aria-label="重做错题"><h2>重做错题</h2>
      <p><p.MathText text={p.redoMistake.question} /></p>
      <label>重做草稿<textarea value={redo.scratch} onChange={e => p.onScratchChange(e.target.value)} /></label>
      {redo.revealed && <p><p.MathText text={p.redoMistake.solution} /></p>}
      <div className={styles.row}>{redo.revealed
        ? <button disabled={p.busy} onClick={p.onFinishRedoDelete}>已重做，删除</button>
        : <button onClick={p.onRevealRedo}>查看解法</button>}
        <button disabled={p.busy} onClick={p.onKeep}>保留此题</button></div></section>}
    <div className={styles.filters}>
      <label>按标签筛选<select value={p.tagFilter} onChange={e => p.onTagFilter(e.target.value)}>
        <option value="">全部标签</option>{p.tags.map(tag => <option key={tag}>{tag}</option>)}</select></label>
      <label>按知识点筛选<select value={p.topicFilter} onChange={e => p.onTopicFilter(e.target.value)}>
        <option value="">全部知识点</option>{p.topics.map(t => <option value={t.id} key={t.id}>{t.title}</option>)}</select></label>
      <label className={styles.check}><input type="checkbox" checked={p.pendingOnly} onChange={e => p.onPendingOnly(e.target.checked)} />只看待复习</label>
      {(p.tagFilter || p.topicFilter || p.pendingOnly) && <button onClick={() => {
        p.onTagFilter(''); p.onTopicFilter(''); p.onPendingOnly(false)
      }}>清除筛选</button>}
      {p.mistakes && <span className={ui.muted}>{p.mistakes.length} 道题</span>}
    </div>
    {p.loading && <p role="status">正在加载错题…</p>}
    {p.mistakes?.length === 0 && <p>{p.tagFilter || p.topicFilter || p.pendingOnly ? '当前筛选条件下没有错题。' : '暂无错题。'}</p>}
    {p.mistakes?.map(item => <details className={ui.disclosure} key={item.id}>
      <summary>{item.title} <span className={ui.muted}>· {item.status === 'reviewed' ? '已复习' : '待复习'}</span></summary>
      <div className={styles.card}>
        <div className={styles.row}>{item.tags.map(tag => <button key={tag} className={styles.chip}
          title={'筛选标签：' + tag} onClick={() => p.onTagFilter(tag)}>{tag}</button>)}
          {item.topicIds.map(id => names.has(id)
            ? <a className={styles.topic} key={id} href={knowledgeLink(id)} title={'查看知识点：' + names.get(id)}>{names.get(id)} ↗</a>
            : <span key={id} className={ui.muted}>{id}（已移出教材）</span>)}</div>
        <p><p.MathText text={item.question} /></p>
        <button aria-expanded={p.answerIds.includes(item.id)} onClick={() => p.onToggleAnswer(item.id)}>
          {p.answerIds.includes(item.id) ? '收起解法' : '查看错因与解法'}</button>
        {p.answerIds.includes(item.id) && <dl className={styles.fields}>
          {item.reason && <><dt>错因</dt><dd><p.MathText text={item.reason} /></dd></>}
          <dt>正确解法</dt><dd><p.MathText text={item.solution} /></dd></dl>}
        <fieldset className={styles.actions} disabled={p.busy || !!redo || !!p.editor}>
          <button onClick={() => p.onSetReviewed(item.id, item.status !== 'reviewed')}>{item.status === 'reviewed' ? '改回待复习' : '标为已复习'}</button>
          <button onClick={() => p.onStartEdit(item.id)}>编辑</button>
          <button onClick={() => p.onStartRedo(item.id)}>重做后再删除</button>
          <button className={styles.danger} onClick={() => p.onDelete(item.id)}>直接删除</button>
        </fieldset>
      </div>
    </details>)}
  </section>
}
