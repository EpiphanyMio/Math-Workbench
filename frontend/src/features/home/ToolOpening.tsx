import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import styles from './toolOpening.module.css'

export type ToolOpeningDetails = { href: string; image: string; bounds: DOMRect; sourceHash: string }

type ToolOpeningProps = {
  tool: ToolOpeningDetails
  routeReady: boolean
  onNavigate: (tool: ToolOpeningDetails) => void
  onFinish: () => void
}

export function ToolOpening({ tool, routeReady, onNavigate, onFinish }: ToolOpeningProps) {
  const overlay = useRef<HTMLDivElement>(null)
  const cover = useRef<HTMLDivElement>(null)
  const blurredImage = useRef<HTMLImageElement>(null)
  const { top, left, width, height } = tool.bounds

  useLayoutEffect(() => {
    if (!cover.current || !blurredImage.current) return
    const x = window.innerWidth / 2 - (left + width / 2)
    const y = window.innerHeight / 2 - (top + height / 2)
    const scale = Math.max(window.innerWidth / width, window.innerHeight / height) * 1.05

    const zoom = cover.current.animate([
      { transform: 'translate3d(0, 0, 0) scale(1)' },
      { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` },
    ], { duration: 320, easing: 'cubic-bezier(.22, .7, .25, 1)', fill: 'both' })
    const soften = blurredImage.current.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 65, duration: 255, easing: 'ease-in-out', fill: 'both',
    })
    zoom.onfinish = () => { onNavigate(tool) }

    return () => {
      zoom.cancel()
      soften.cancel()
    }
  }, [tool, top, left, width, height, onNavigate])

  useLayoutEffect(() => {
    if (!routeReady || !overlay.current) return
    const reveal = overlay.current.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 180, easing: 'ease-out', fill: 'forwards',
    })
    reveal.onfinish = onFinish
    return () => { reveal.cancel() }
  }, [routeReady, onFinish])

  return createPortal(
    <div className={styles.overlay} ref={overlay} data-tool-opening="" aria-hidden="true">
      <div className={styles.cover} ref={cover} style={{ top, left, width, height }}>
        <img src={tool.image} alt="" />
        <img className={styles.blurred} src={tool.image} ref={blurredImage} alt="" />
      </div>
    </div>,
    document.body,
  )
}
