import katex from 'katex'
import 'katex/dist/katex.min.css'

/** Render plain text plus $inline$ and $$display$$ math using bundled fonts. */
export function MathText({ text }: { text: string }) {
  const parts = text.split(/((?<!\\)\$\$[\s\S]+?(?<!\\)\$\$|(?<!\\)\$(?!\$)(?:\\.|[^$\n\\])+?(?<!\\)\$)/g)
  return <span style={{ whiteSpace: 'pre-wrap' }}>{parts.map((part, index) => {
    if (index % 2 === 0) return part.replace(/\\\$/g, '$')
    const displayMode = part.startsWith('$$')
    const width = displayMode ? 2 : 1
    const html = katex.renderToString(part.slice(width, -width), {
      displayMode, throwOnError: false, trust: false, output: 'htmlAndMathml',
    })
    return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />
  })}</span>
}
