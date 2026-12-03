import katex from 'katex'
import 'katex/dist/katex.min.css'
import styles from './view.module.css'

export function PlotFormula({ expression }: { expression: string }) {
  const latex = expression.trim()
    .replace(/\\abs\s*(?=\()/g, '\\operatorname{abs}')
    .replace(/(?<![\\A-Za-z_])(log10|asin|acos|atan|sin|cos|tan|exp|log|ln|sqrt|abs)(?=\s*\()/g, (name) => {
      if (name === 'log10') return '\\log_{10}'
      if (name === 'sqrt' || name === 'abs') return '\\operatorname{' + name + '}'
      return '\\' + (name.startsWith('a') ? 'arc' + name.slice(1) : name)
    })
    .replace(/(?<![\\A-Za-z_])pi(?![A-Za-z_])/g, '\\pi ')
    .replaceAll('□', '\\square ')

  try {
    const html = katex.renderToString('\\displaystyle y = ' + latex, {
      output: 'htmlAndMathml',
      trust: false,
      maxExpand: 100,
      maxSize: 10,
    })
    return <span dangerouslySetInnerHTML={{ __html: html }} />
  } catch (error) {
    if (!(error instanceof katex.ParseError)) throw error
    return <code className={styles.formulaSource}>{expression}</code>
  }
}
