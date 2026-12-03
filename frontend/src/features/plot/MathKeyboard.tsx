import { useState } from 'react'
import styles from './view.module.css'

type Key = { label: string; text: string; select?: [number, number]; description?: string; wrap?: (argument: string) => string }
const literal = (label: string, text = label): Key => ({ label, text })

function template(label: string, text: string, description: string): Key {
  const start = text.indexOf('□')
  return { label, text, select: [start, start + 1], description }
}

function functionKey(label: string, name: string, description: string): Key {
  const text = name + 'x'
  return {
    label: label + ' x', text, description,
    wrap: (argument) => argument.trim() === 'x' ? text : name + '(' + argument + ')',
  }
}

const numbers = [
  [literal('𝑥', 'x'), literal('π', '\\pi '), literal('𝑒', 'e'), literal('7'), literal('8'), literal('9'), literal('×', '\\times '), literal('÷', '\\div ')],
  [literal('□²', '^{2}'), template('□ⁿ', '^{□}', '次方'), template('√□', '\\sqrt{□}', '平方根'), template('|□|', '\\abs(□)', '绝对值'), literal('4'), literal('5'), literal('6'), literal('+')],
  [template('□⁄□', '\\frac{□}{□}', '分数'), literal('('), literal(')'), literal('−', '-'), literal('1'), literal('2'), literal('3'), literal('0')],
]

const functions = [
  [functionKey('sin', 'sin', '正弦'), functionKey('cos', 'cos', '余弦'), functionKey('tan', 'tan', '正切')],
  [functionKey('arcsin', 'arcsin', '反正弦'), functionKey('arccos', 'arccos', '反余弦'), functionKey('arctan', 'arctan', '反正切')],
  [functionKey('ln', 'ln', '自然对数'), functionKey('log₁₀', 'log10', '常用对数'), functionKey('exp', 'exp', '指数函数')],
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

export function MathKeyboard({ onInsert, onEdit, onCommit, onClose, commitLabel = '绘制当前函数', clearLabel = '清空' }: {
  onInsert: (text: string, select?: [number, number], wrap?: (argument: string) => string) => void
  onEdit: (action: Edit) => void
  onCommit: () => void
  onClose: () => void
  commitLabel?: string
  clearLabel?: string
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
        <button type="button" className={styles.clearKey} onClick={() => onEdit('clear')}>{clearLabel}</button>
        <button type="button" className={styles.closeKey} onClick={onClose} aria-label="收起数学键盘" title="收起数学键盘">×</button>
      </div>
      {layouts[layout].map((row, index) => (
        <div className={styles.keyRow} key={index}>
          {row.map(({ label, text, select, description, wrap }) => (
            <button key={label} type="button" aria-label={description} onClick={() => onInsert(text, select, wrap)}>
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
        <button type="button" className={styles.actionKey} aria-label={commitLabel} title={commitLabel} onClick={onCommit}>↵</button>
      </div>
    </div>
  )
}
