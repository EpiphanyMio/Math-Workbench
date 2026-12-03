import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react'
import { AccordionGallery } from './AccordionGallery'
import type { ToolOpeningDetails } from './ToolOpening'
import atomLogo from './atom-logo.svg'
import knowledgeCover from './knowledge-cover.webp'
import mistakesCover from './mistakes-cover.webp'
import plotCover from './plot-cover.webp'
import styles from './home.module.css'

const ElectricLogo = lazy(() => import('../../components/ElectricLogo'))
const titleLines = ['数学分析', '学习工作台'] as const
const titleText = titleLines.join('')
const toolCovers = { plot: plotCover, knowledge: knowledgeCover, mistakes: mistakesCover }

function TypedTitle() {
  const [fontReady, setFontReady] = useState(false)

  useEffect(() => {
    let active = true
    const startTyping = () => {
      if (active) setFontReady(true)
    }
    Promise.resolve(document.fonts?.load('1em "Ark Pixel"', titleText)).then(startTyping, startTyping)
    return () => { active = false }
  }, [])

  let start = 0

  return (
    <span className={styles.titleTyping} data-font-ready={fontReady ? '' : undefined} aria-hidden="true">
      {titleLines.map((line, index) => {
        const glyphs = Array.from(line)
        const timing = { '--line-start': start, '--glyph-count': glyphs.length } as CSSProperties
        start += glyphs.length + 1

        return (
          <span
            className={index === 0 ? styles.titleLine : `${styles.titleLine} ${styles.titleSecondary}`}
            style={timing}
            key={line}
          >
            {glyphs.map((glyph, glyphIndex) => (
              <span
                className={styles.titleGlyph}
                style={{ '--glyph-step': glyphIndex + 1 } as CSSProperties}
                key={glyphIndex}
              >
                {glyph}
              </span>
            ))}
          </span>
        )
      })}
    </span>
  )
}

type ModuleLink = { id: keyof typeof toolCovers; label: string; description: string }

type HomeViewProps = {
  modules: readonly ModuleLink[]
  onOpenTool: (tool: ToolOpeningDetails) => void
}

export function HomeView({ modules, onOpenTool }: HomeViewProps) {
  return (
    <>
      <section className={styles.hero} id="home" aria-labelledby="home-title">
        <div className={styles.intro}>
          <h1 id="home-title" aria-label={titleText}>
            <TypedTitle />
            <span className={styles.titleMark} aria-hidden="true">
              <Suspense fallback={<span className={styles.titleLogo} />}>
                <ElectricLogo
                  src={atomLogo}
                  className={styles.titleLogo}
                  scale={0.86}
                  glow={0}
                  thickness={0.95}
                  strands={2}
                  bend={0.32}
                  crackle={0.5}
                  arcs={0}
                  flicker={0.3}
                  cursorRadius={78}
                />
              </Suspense>
            </span>
          </h1>
          <p>绘制函数图像，查阅章节定理，复习错题。</p>
        </div>
      </section>
      <section className={styles.tools} aria-labelledby="home-tools-title">
        <div className={styles.toolsContent}>
          <h2 id="home-tools-title">学习工具</h2>
          <AccordionGallery
            labelledBy="home-tools-title"
            onOpenTool={onOpenTool}
            items={modules.map(({ id, label, description }) => ({
              href: `#${id}`,
              label,
              description,
              image: toolCovers[id],
            }))}
          />
        </div>
      </section>
    </>
  )
}
