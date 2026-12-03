import katex from 'katex'
import 'katex/dist/katex.min.css'
import styles from './view.module.css'

const shorthandFunction = /(?<![\\A-Za-z_])\\?(log10|arcsin|arccos|arctan|asin|acos|atan|sin|cos|tan|exp|log|ln|sqrt|abs)[ \t]*(?=x(?![A-Za-z0-9_]))/g
const plainFunction = /(?<![\\A-Za-z_])(log10|arcsin|arccos|arctan|asin|acos|atan|sin|cos|tan|exp|log|ln|sqrt|abs)(?=\s*[(\{])/g

function latexFunction(name: string) {
  if (name === 'log10') return '\\log_{10}'
  if (name === 'sqrt' || name === 'abs') return '\\operatorname{' + name + '}'
  if (name === 'asin' || name === 'acos' || name === 'atan') return '\\arc' + name.slice(1)
  return '\\' + name
}

export function PlotFormula({ expression }: { expression: string }) {
  const latex = expression.trim()
    .replace(/\\abs\s*(?=[(\{])/g, '\\operatorname{abs}')
    .replace(shorthandFunction, (_, name: string) => latexFunction(name) + ' ')
    .replace(plainFunction, (_, name: string) => latexFunction(name))
    .replace(/(?<![\\A-Za-z_])pi(?![A-Za-z_])/g, '\\pi ')
    .replaceAll('□', '\\square ')

  try {
    const html = katex.renderToString(latex, {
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
