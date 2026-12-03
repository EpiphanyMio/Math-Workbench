import { FormulaField } from './FormulaField'
import { useResource } from '../../api/useResource'
import ui from '../../ui.module.css'
import styles from './view.module.css'
import type { MistakesViewProps } from './view-props'

export function Editor(p: MistakesViewProps) {
  const { data: knowledge, error: knowledgeError } = useResource(p.api.knowledgeOptions)
  if (!p.editor) return null
  const { id, draft } = p.editor
  return <form className={styles.editor} onSubmit={event => { event.preventDefault(); void p.onSave() }}>
    <fieldset disabled={p.busy}>
      <legend>{id ? '编辑错题' : '新增错题'}</legend>
      <FormulaField label="题目（必填）" multiline autoFocus required value={draft.question} onChange={question => p.onDraftChange({ question })} />
      <FormulaField label="正确解法（必填）" multiline required value={draft.solution} onChange={solution => p.onDraftChange({ solution })} />
      <FormulaField label="错因" value={draft.reason} onChange={reason => p.onDraftChange({ reason })} />
      <details><summary>關聯知識{draft.knowledgeIds.length > 0 && `（已選 ${draft.knowledgeIds.length} 項）`}</summary>
        {knowledgeError && <p role="alert" className={ui.error}>{knowledgeError}</p>}
        {!knowledge && !knowledgeError && <p role="status">正在載入關聯知識…</p>}
        {knowledge?.length === 0 && <p className={ui.muted}>暫無知識條目。</p>}
        {!!knowledge?.length && <div className={styles.knowledgeOptions}>{knowledge.map(item =>
          <label key={item.id} className={styles.knowledgeOption}>
            <span>{item.title}</span>
            <input type="checkbox" checked={draft.knowledgeIds.includes(item.id)} onChange={event =>
              p.onDraftChange({ knowledgeIds: event.target.checked
                ? [...draft.knowledgeIds, item.id]
                : draft.knowledgeIds.filter(id => id !== item.id) })} />
          </label>)}</div>}
      </details>
      <details><summary>预览数学公式</summary>
        <p className={ui.muted}>{'行内公式可用 $…$ 或 \\(…\\)，独立公式可用 $$…$$ 或 \\[…\\]。'}</p>
        <dl className={styles.fields}>{[['题目', draft.question], ['错因', draft.reason], ['正确解法', draft.solution]]
          .filter(([, value]) => value.trim()).map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd><p.MathText text={value} /></dd></div>)}</dl>
      </details>
      <div className={styles.row}><button className={styles.primary} type="submit">保存错题</button>
        <button type="button" onClick={p.onCancelEdit}>取消</button></div>
    </fieldset>
  </form>
}
