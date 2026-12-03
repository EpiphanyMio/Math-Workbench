import { useLayoutEffect, useRef } from 'react'
import ui from '../../ui.module.css'
import { DemoGraph } from './DemoGraph'
import { MathKeyboard } from './MathKeyboard'
import { PlotFormula } from './PlotFormula'
import styles from './view.module.css'
import type { PlotViewProps } from './view-props'

export function PlotView({ fields, result, error, loading, onFieldChange, onSample }: PlotViewProps) {
  const editor = useRef<HTMLInputElement>(null)
  const selection = useRef<[number, number]>()

  useLayoutEffect(() => {
    if (!selection.current) return
    editor.current?.setSelectionRange(...selection.current)
    selection.current = undefined
  }, [fields.expression])

  function replace(start: number, end: number, text: string, range?: [number, number]) {
    const expression = fields.expression.slice(0, start) + text + fields.expression.slice(end)
    if (expression.length > 512) return
    const [from, to] = range ?? [text.length, text.length]
    const next: [number, number] = [start + from, start + to]
    editor.current?.focus()
    if (expression === fields.expression) {
      editor.current?.setSelectionRange(...next)
    } else {
      selection.current = next
      onFieldChange('expression', expression)
    }
  }

  function insert(text: string, range?: [number, number]) {
    const start = editor.current?.selectionStart ?? fields.expression.length
    const end = editor.current?.selectionEnd ?? start
    if (range && end > start && fields.expression.slice(start, end) !== '□') {
      const selected = fields.expression.slice(start, end)
      const filled = text.slice(0, range[0]) + selected + text.slice(range[1])
      const next = filled.indexOf('□')
      replace(start, end, filled, next < 0 ? undefined : [next, next + 1])
      return
    }
    replace(start, end, text, range)
  }

  function edit(action: 'left' | 'right' | 'backspace' | 'clear') {
    const input = editor.current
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
    <section aria-labelledby="plot-title">
      <h1 id="plot-title" className={ui.title}>函数绘图</h1>
      <p>{String.raw`输入 LaTeX 表达式，例如 \sin(x) 或 \frac{1}{x}。`}</p>
      <form onSubmit={(event) => {
        event.preventDefault()
        onSample()
      }}>
        <label className={styles.expression}>
          函数表达式
          <input
            ref={editor} name="expression" value={fields.expression} required maxLength={512}
            autoComplete="off" autoCapitalize="off" spellCheck={false}
            onChange={(event) => onFieldChange('expression', event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Tab' || event.shiftKey) return
              const input = event.currentTarget
              const next = input.value.indexOf('□', input.selectionEnd ?? 0)
              if (next < 0) return
              event.preventDefault()
              input.setSelectionRange(next, next + 1)
            }}
          />
        </label>
        {fields.expression.trim() && (
          <div className={styles.formulaPreview} role="group" aria-label="公式预览">
            <PlotFormula expression={fields.expression} />
          </div>
        )}
        <MathKeyboard onInsert={insert} onEdit={edit} loading={loading} />
        <div className={styles.form}>
          <label>
            横轴下界
            <input
              name="xMin" type="number" step="any" value={fields.xMin} required
              onChange={(event) => onFieldChange('xMin', event.currentTarget.value)}
            />
          </label>
          <label>
            横轴上界
            <input
              name="xMax" type="number" step="any" value={fields.xMax} required
              onChange={(event) => onFieldChange('xMax', event.currentTarget.value)}
            />
          </label>
          <button type="submit" disabled={loading}>{loading ? '绘图中…' : '生成图像'}</button>
        </div>
      </form>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.panel} aria-live="polite" aria-busy={loading} aria-label="绘图结果">
        <h2 className={styles.resultTitle}>函数图像</h2>
        {result && <p className={styles.resultFormula}><PlotFormula expression={result.expression} /></p>}
        {result?.imageUrl && <img className={styles.plotImage} src={result.imageUrl} alt={`函数图像：${result.expression}`} />}
        {result && !result.imageUrl && result.segments.length > 0 && <DemoGraph {...result} />}
        {result && result.segments.length === 0 && <p>所选区间内没有可绘制的采样点。</p>}
        {!result && <p>{loading ? '正在生成函数图像…' : '提交表达式后，函数图像会显示在这里。'}</p>}
      </div>
    </section>
  )
}
