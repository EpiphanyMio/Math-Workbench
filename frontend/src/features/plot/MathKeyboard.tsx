import { useState } from 'react'
import styles from './view.module.css'

type Key = { label: string; text: string; select?: [number, number]; description?: string }
const literal = (label: string, text = label): Key => ({ label, text })

function template(label: string, text: string, description: string): Key {
  const start = text.indexOf('□')
  return { label, text, select: [start, start + 1], description }
}

const numbers = [
  [literal('𝑥', 'x'), literal('π', '\\pi '), literal('𝑒', 'e'), literal('7'), literal('8'), literal('9'), literal('×', '\\times '), literal('÷', '\\div ')],
  [literal('□²', '^{2}'), template('□ⁿ', '^{□}', '次方'), template('√□', '\\sqrt{□}', '平方根'), template('|□|', '\\abs(□)', '绝对值'), literal('4'), literal('5'), literal('6'), literal('+')],
  [template('□⁄□', '\\frac{□}{□}', '分数'), literal('('), literal(')'), literal('−', '-'), literal('1'), literal('2'), literal('3'), literal('0')],
]

const functions = [
  [template('sin', '\\sin(□)', '正弦'), template('cos', '\\cos(□)', '余弦'), template('tan', '\\tan(□)', '正切')],
  [template('sin⁻¹', '\\arcsin(□)', '反正弦'), template('cos⁻¹', '\\arccos(□)', '反余弦'), template('tan⁻¹', '\\arctan(□)', '反正切')],
  [template('ln', '\\ln(□)', '自然对数'), template('log₁₀', 'log10(□)', '常用对数'), template('eⁿ', '\\exp(□)', '指数函数')],
]

const layouts = {
  '123': numbers,
  'f(x)': functions,
  ABC: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => Array.from(row, (letter) => literal(letter))),
  '#&¬': [
    [literal('('), literal(')'), literal('{'), literal('}'), literal('^')],
    [literal('+'), literal('−', '-'), literal('·', '\\cdot '), literal('÷', '/'), literal('π', '\\pi ')],
  ],
}

type Edit = 'left' | 'right' | 'backspace' | 'clear'

export function MathKeyboard({ onInsert, onEdit, loading }: {
  onInsert: (text: string, select?: [number, number]) => void
  onEdit: (action: Edit) => void
  loading: boolean
}) {
  const [layout, setLayout] = useState<keyof typeof layouts>('123')
  return (
    <div className={styles.keyboard} role="group" aria-label="数学键盘"
      onMouseDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) event.preventDefault()
      }}>
      <div className={styles.layouts} role="group" aria-label="键盘布局">
        {(Object.keys(layouts) as (keyof typeof layouts)[]).map((name) => (
          <button key={name} type="button" aria-pressed={name === layout} onClick={() => setLayout(name)}>
            {name}
          </button>
        ))}
        <button type="button" className={styles.clearKey} onClick={() => onEdit('clear')}>清空</button>
      </div>
      {layouts[layout].map((row, index) => (
        <div className={styles.keyRow} key={index}>
          {row.map(({ label, text, select, description }) => (
            <button key={label} type="button" aria-label={description} onClick={() => onInsert(text, select)}>
              {label}
            </button>
          ))}
        </div>
      ))}
      <div className={styles.keyRow}>
        <button type="button" onClick={() => onInsert('.')}>.</button>
        <button type="button" aria-label="空格" onClick={() => onInsert(' ')}>␣</button>
        <button type="button" className={styles.actionKey} aria-label="向左移动光标" onClick={() => onEdit('left')}>‹</button>
        <button type="button" className={styles.actionKey} aria-label="向右移动光标" onClick={() => onEdit('right')}>›</button>
        <button type="button" className={styles.actionKey} aria-label="删除" onClick={() => onEdit('backspace')}>⌫</button>
        <button type="submit" className={styles.actionKey} aria-label="生成图像" disabled={loading}>↵</button>
      </div>
    </div>
  )
}
