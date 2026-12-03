import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { PlotGraph } from './PlotGraph'
import { MathKeyboard } from './MathKeyboard'
import { PlotFormula } from './PlotFormula'
import styles from './view.module.css'
import type { PlotViewProps } from './view-props'

export function PlotView({
  rows, series, bounds, range, rangeError,
  onAdd, onEdit, onRemove, onToggle, onCommit, onRangeChange, onRangeApply, onZoom, onReset,
}: PlotViewProps) {
  const [activeId, setActiveId] = useState(rows[0].id)
  const [keyboardOpen, setKeyboardOpen] = useState(true)
  const editors = useRef(new Map<number, HTMLInputElement>())
  const pendingFocus = useRef<number>()
  const selection = useRef<{ id: number; start: number; end: number }>()
  const activeRow = rows.find((row) => row.id === activeId) ?? rows[0]

  useLayoutEffect(() => {
    if (pendingFocus.current !== undefined) {
      editors.current.get(pendingFocus.current)?.focus()
      pendingFocus.current = undefined
    }
    if (selection.current) {
      const { id, start, end } = selection.current
      editors.current.get(id)?.setSelectionRange(start, end)
      selection.current = undefined
    }
  }, [rows])

  function addRow() {
    const id = onAdd()
    pendingFocus.current = id
    setActiveId(id)
  }

  function removeRow(id: number) {
    if (id === activeRow.id) {
      const index = rows.findIndex((row) => row.id === id)
      const next = rows[index + 1] ?? rows[index - 1] ?? rows[index]
      pendingFocus.current = next.id
      setActiveId(next.id)
    }
    onRemove(id)
  }

  function replace(start: number, end: number, text: string, range?: [number, number]) {
    const input = editors.current.get(activeRow.id)
    const expression = activeRow.expression.slice(0, start) + text + activeRow.expression.slice(end)
    if (!input || expression.length > 512) return

    const [from, to] = range ?? [text.length, text.length]
    input.focus()
    if (expression === activeRow.expression) {
      input.setSelectionRange(start + from, start + to)
    } else {
      selection.current = { id: activeRow.id, start: start + from, end: start + to }
      onEdit(activeRow.id, expression)
    }
  }

  function insert(text: string, range?: [number, number], wrap?: (argument: string) => string) {
    const input = editors.current.get(activeRow.id)
    const start = input?.selectionStart ?? activeRow.expression.length
    const end = input?.selectionEnd ?? start
    const selected = activeRow.expression.slice(start, end)
    if (wrap && selected.trim() && selected !== '□') {
      replace(start, end, wrap(selected))
      return
    }
    if (range && selected && selected !== '□') {
      const filled = text.slice(0, range[0]) + selected + text.slice(range[1])
      const next = filled.indexOf('□')
      replace(start, end, filled, next < 0 ? undefined : [next, next + 1])
      return
    }
    replace(start, end, text, range)
  }

  function edit(action: 'left' | 'right' | 'backspace' | 'clear') {
    const input = editors.current.get(activeRow.id)
    if (!input) return

    const start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? start
    if (action === 'clear') {
      replace(0, input.value.length, '')
      return
    }
    if (action === 'backspace') {
      replace(start === end ? Math.max(0, start - 1) : start, end, '')
      return
    }
    const position = action === 'left'
      ? Math.max(0, start - Number(start === end))
      : Math.min(input.value.length, end + Number(start === end))
    input.focus()
    input.setSelectionRange(position, position)
  }

  return (
    <section className={styles.workbench} aria-labelledby="plot-title">
      <header className={styles.toolbar}>
        <h1 id="plot-title">函数绘图</h1>
        <button type="button" className={styles.keyboardToggle} aria-pressed={keyboardOpen}
          onClick={() => setKeyboardOpen(!keyboardOpen)}>
          <span aria-hidden="true">⌨</span> 数学键盘
        </button>
      </header>

      <section className={styles.sidebar} aria-labelledby="plot-functions">
        <div className={styles.sidebarHeader}>
          <h2 id="plot-functions">函数列表</h2>
          <button type="button" className={styles.addButton} onClick={addRow}>
            <span aria-hidden="true">＋</span> 添加函数
          </button>
        </div>

        <ul className={styles.entries}>
          {rows.map(({ id, expression, color, visible, status }) => (
            <li key={id} className={styles.entry} data-active={activeRow.id === id}
              style={{ '--series-color': color } as CSSProperties}>
              <button type="button" className={styles.visibility} aria-pressed={visible}
                aria-label={'显示函数 f' + id} title={visible ? '隐藏曲线' : '显示曲线'}
                onClick={() => onToggle(id)} />
              <div className={styles.entryBody}>
                <div className={styles.equation}>
                  <label className={styles.functionName} htmlFor={'plot-function-' + id}>
                    <span aria-hidden="true">f<sub>{id}</sub>(x) =</span>
                    <span className={styles.srOnly}>{'函数 f' + id + ' 表达式'}</span>
                  </label>
                  <div className={styles.editor}>
                    <input
                      id={'plot-function-' + id}
                      ref={(input) => {
                        if (input) editors.current.set(id, input)
                        else editors.current.delete(id)
                      }}
                      value={expression} maxLength={512} placeholder="如 sinx 或 sin(x+1)"
                      autoComplete="off" autoCapitalize="off" spellCheck={false}
                      data-preview={Boolean(expression.trim())}
                      aria-describedby={status ? 'plot-status-' + id : undefined}
                      onFocus={() => setActiveId(id)}
                      onChange={(event) => onEdit(id, event.currentTarget.value)}
                      onKeyDown={(event) => {
                        if (event.nativeEvent.isComposing) return
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          onCommit(id)
                          return
                        }
                        if (event.key !== 'Tab' || event.shiftKey) return
                        const input = event.currentTarget
                        const next = input.value.indexOf('□', input.selectionEnd ?? 0)
                        if (next < 0) return
                        event.preventDefault()
                        input.setSelectionRange(next, next + 1)
                      }}
                    />
                    {expression.trim() && (
                      <div className={styles.expressionPreview} aria-hidden="true">
                        <PlotFormula expression={expression} />
                      </div>
                    )}
                  </div>
                </div>
                {status && <p id={'plot-status-' + id} className={styles.status} role="status">{status}</p>}
              </div>
              <button type="button" className={styles.removeButton} title="移除函数"
                aria-label={'移除函数 f' + id} onClick={() => removeRow(id)}>×</button>
            </li>
          ))}
        </ul>

        <form className={styles.range} onSubmit={(event) => {
          event.preventDefault()
          onRangeApply()
        }}>
          <h2>横轴范围</h2>
          <div className={styles.rangeFields}>
            <label>
              下界
              <input name="xMin" type="number" step="any" value={range.xMin}
                onChange={(event) => onRangeChange('xMin', event.currentTarget.value)} />
            </label>
            <label>
              上界
              <input name="xMax" type="number" step="any" value={range.xMax}
                onChange={(event) => onRangeChange('xMax', event.currentTarget.value)} />
            </label>
            <button type="submit">应用</button>
          </div>
          {rangeError && <p className={styles.status} role="alert">{rangeError}</p>}
        </form>
      </section>

      {keyboardOpen && (
        <div className={styles.keyboardDock}>
          <MathKeyboard onInsert={insert} onEdit={edit} onCommit={() => onCommit(activeRow.id)}
            onClose={() => setKeyboardOpen(false)} />
        </div>
      )}

      <section className={styles.chart} aria-label="绘图结果">
        <PlotGraph bounds={bounds} series={series} />
        <div className={styles.chartTools} role="group" aria-label="图像视图">
          <button type="button" aria-label="缩小横轴" title="缩小横轴" onClick={() => onZoom(2)}>−</button>
          <button type="button" aria-label="放大横轴" title="放大横轴" onClick={() => onZoom(.5)}>+</button>
          <button type="button" onClick={onReset}>重置视图</button>
        </div>
        <span className={styles.chartCount} aria-live="polite">{series.length} 条曲线</span>
      </section>
    </section>
  )
}
