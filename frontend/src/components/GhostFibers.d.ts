import type { ComponentType } from 'react'

type GhostFibersProps = {
  glowColor?: string
  layers?: number
  twist?: number
  threads?: number
  fiberStyle?: 'dots' | 'dashes' | 'lines'
  depthOfField?: number
  hoverEffect?: 'focus' | 'part' | 'none'
  intro?: boolean
  mouseInteraction?: boolean
}

declare const GhostFibers: ComponentType<GhostFibersProps>

export default GhostFibers
