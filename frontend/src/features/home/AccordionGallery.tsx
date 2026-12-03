import { useId, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import type { ToolOpeningDetails } from './ToolOpening'
import styles from './accordionGallery.module.css'

type GalleryItem = { href: string; label: string; description: string; image: string }

type AccordionGalleryProps = {
  items: readonly GalleryItem[]
  labelledBy: string
  onOpenTool: (tool: ToolOpeningDetails) => void
}

export function AccordionGallery({ items, labelledBy, onOpenTool }: AccordionGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const previousIndex = useRef(activeIndex)
  const panels = useRef<(HTMLAnchorElement | null)[]>([])
  const descriptionId = useId()
  const count = items.length

  useLayoutEffect(() => {
    const animate = previousIndex.current !== activeIndex &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    previousIndex.current = activeIndex

    const expandRatio = 0.52
    const expandedGrow = count > 1 ? expandRatio * (count - 1) / (1 - expandRatio) : 1
    const timeline = gsap.timeline()

    panels.current.slice(0, count).forEach((panel, index) => {
      if (!panel) return
      const offset = activeIndex - index
      const direction = Math.sign(offset)

      timeline.to(panel, {
        '--panel-grow': offset === 0 ? expandedGrow : 1,
        '--panel-tilt': `${direction * 7}deg`,
        '--image-drift': `${offset * 2}%`,
        '--image-shade': offset === 0 ? 0 : 0.36,
        duration: animate ? 0.55 : 0,
        ease: 'power3.out',
      }, 0)
    })

    return () => { timeline.kill() }
  }, [activeIndex, count])

  return (
    <nav className={styles.gallery} aria-labelledby={labelledBy}>
      {items.map((item, index) => (
        <a
          key={item.href}
          ref={(element) => { panels.current[index] = element }}
          className={styles.panel}
          data-active={index === activeIndex ? '' : undefined}
          href={item.href}
          aria-label={item.label}
          aria-describedby={`${descriptionId}-${index}`}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setActiveIndex(index)
          }}
          onClick={(event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
              event.shiftKey || event.altKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

            event.preventDefault()
            onOpenTool({
              href: item.href,
              image: item.image,
              bounds: event.currentTarget.getBoundingClientRect(),
              sourceHash: window.location.hash,
            })
          }}
          onFocus={() => setActiveIndex(index)}
          onKeyDown={(event) => {
            const next = ['ArrowRight', 'ArrowDown'].includes(event.key)
            const previous = ['ArrowLeft', 'ArrowUp'].includes(event.key)
            if (!next && !previous) return

            event.preventDefault()
            panels.current[(index + (next ? 1 : -1) + count) % count]?.focus({ preventScroll: true })
          }}
        >
          <img className={styles.image} src={item.image} alt="" draggable={false} />
          <span className={styles.caption}>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.description} id={`${descriptionId}-${index}`}>{item.description}</span>
          </span>
          <span className={styles.arrow} aria-hidden="true">↗</span>
        </a>
      ))}
    </nav>
  )
}
