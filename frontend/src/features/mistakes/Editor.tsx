import { FormulaField } from './FormulaField'
import { TopicOptions } from './TopicOptions'
import ui from '../../ui.module.css'
import styles from './view.module.css'
import type { MistakesViewProps } from './view-props'

export function Editor(p: MistakesViewProps) {
  if (!p.editor) return null
  const { id, draft } = p.editor
  const names = p.topicLabels
  const selected = draft.topicIds.filter(id => names.has(id))
  const suggestions = p.suggestions.filter(t => !draft.topicIds.includes(t.id))
  return <form className={styles.editor} onSubmit={event => { event.preventDefault(); void p.onSave() }}>
    <fieldset disabled={p.busy}>
      <legend>{id ? '编辑错题' : '新增错题'}</legend>
      <FormulaField label="题目（必填）" multiline autoFocus required value={draft.question} onChange={question => p.onDraftChange({ question })} />
      <FormulaField label="正确解法（必填）" multiline required value={draft.solution} onChange={solution => p.onDraftChange({ solution })} />
      <FormulaField label="错因" value={draft.reason} onChange={reason => p.onDraftChange({ reason })} />
      <FormulaField label="标题" placeholder="默认取题目首行" value={draft.title} onChange={title => p.onDraftChange({ title })} />
      <label>分类标签<input placeholder="例如：漏看条件，计算失误（多个用逗号分隔）"
        defaultValue={draft.tags.join('，')} onChange={e => p.onDraftChange({
          tags: [...new Set(e.target.value.split(/[,，、]/).map(tag => tag.trim()).filter(Boolean))],
        })} /></label>
      <label>关联知识点<select value="" onChange={e => { if (e.target.value) p.onSetTopics([...draft.topicIds, e.target.value]) }}>
        <option value="">选择教材条目</option><TopicOptions notebook={p} excluded={draft.topicIds} />
      </select></label>
      {selected.length > 0 && <div className={styles.row} aria-label="已选知识点">{selected.map(topic =>
        <button key={topic} type="button" className={styles.chip} aria-label={'移除' + (names.get(topic) ?? topic)}
          onClick={() => p.onSetTopics(draft.topicIds.filter(id => id !== topic))}>{names.get(topic) ?? topic} ×</button>)}</div>}
      {suggestions.length > 0 && <div className={styles.row}><span>推荐知识点</span>{suggestions.map(t =>
        <button className={styles.chip} type="button" key={t.id} onClick={() => p.onSetTopics([...draft.topicIds, t.id])}>＋ {names.get(t.id)}</button>)}
        {suggestions.length > 1 && <button type="button" onClick={p.onAcceptSuggestions}>全部接受</button>}</div>}
      <details><summary>预览数学公式</summary>
        <p className={ui.muted}>{'行内公式可用 $…$ 或 \\(…\\)，独立公式可用 $$…$$ 或 \\[…\\]。'}</p>
        <dl className={styles.fields}>{[['标题', draft.title], ['题目', draft.question], ['错因', draft.reason], ['正确解法', draft.solution]]
          .filter(([, value]) => value.trim()).map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd><p.MathText text={value} /></dd></div>)}</dl>
      </details>
      <div className={styles.row}><button className={styles.primary} type="submit">保存错题</button>
        <button type="button" onClick={p.onCancelEdit}>取消</button></div>
    </fieldset>
  </form>
}
