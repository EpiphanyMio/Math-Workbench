import { useEffect, useRef, useState } from 'react'
import styles from './view.module.css'
import type { PlotBounds, PlotSeries } from './view-props'

function getTicks(min: number, max: number, count: number): number[] {
  const span = max - min
  const size = span / count
  const magnitude = 10 ** Math.floor(Math.log10(size))
  const step = ([1, 2, 5, 10].find((factor) => factor >= size / magnitude) ?? 10) * magnitude

  if (!Number.isFinite(step) || step <= 0) {
    return Array.from({ length: count - 1 }, (_, index) => {
      const fraction = (index + 1) / count
      return min * (1 - fraction) + max * fraction
    })
  }

  const start = Math.ceil(min / step)
  return Array.from({ length: count + 2 }, (_, index) => (start + index) * step)
    .filter((value, index, ticks) => value >= min && value <= max && value !== ticks[index - 1])
}

function scaleAxis(min: number, max: number, start: number, end: number) {
  const span = max - min
  if (Number.isFinite(span)) {
    return (value: number) => start + (end - start) * ((value - min) / span)
  }
  const halfSpan = max / 2 - min / 2
  return (value: number) => start + (end - start) * ((value / 2 - min / 2) / halfSpan)
}

function findYBounds(series: PlotSeries[]) {
  let min = 0
  let max = 0
  for (const line of series) {
    for (const segment of line.segments) {
      for (const { y } of segment) {
        min = Math.min(min, y)
        max = Math.max(max, y)
      }
    }
  }

  if (min === max) return { min: -2, max: 2 }
  const padding = (max * .12 - min * .12)
  return {
    min: Math.max(-Number.MAX_VALUE, min - padding),
    max: Math.min(Number.MAX_VALUE, max + padding),
  }
}

function tickLabel(value: number) {
  return Number(value.toPrecision(5)).toString()
}

export function PlotGraph({ bounds, series }: { bounds: PlotBounds; series: PlotSeries[] }) {
  const canvas = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 800, height: 400 })

  useEffect(() => {
    const graph = canvas.current
    if (!graph) return
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width)
      const height = Math.round(entry.contentRect.height)
      if (width > 0 && height > 0) {
        setSize((previous) => previous.width === width && previous.height === height ? previous : { width, height })
      }
    })
    observer.observe(graph)
    return () => observer.disconnect()
  }, [])

  const { width, height } = size
  const { xMin, xMax } = bounds
  const { min: yMin, max: yMax } = findYBounds(series)
  const left = 50
  const right = Math.max(width - 25, left + 1)
  const top = 38
  const bottom = Math.max(height - 34, top + 1)
  const x = scaleAxis(xMin, xMax, left, right)
  const y = scaleAxis(yMin, yMax, bottom, top)
  const xAxis = y(Math.max(yMin, Math.min(0, yMax)))
  const yAxis = x(Math.max(xMin, Math.min(0, xMax)))
  const xCount = Math.max(2, Math.floor((right - left) / 68))
  const yCount = Math.max(2, Math.floor((bottom - top) / 46))
  const xTicks = getTicks(xMin, xMax, xCount)
  const yTicks = getTicks(yMin, yMax, yCount)
  const xLabelY = Math.min(height - 15, xAxis + 18)
  const yLabelX = Math.max(left - 8, yAxis - 9)

  return (
    <svg ref={canvas} className={styles.graph} viewBox={'0 0 ' + width + ' ' + height}
      role="img" aria-label={'函数图像，' + series.length + ' 条可见曲线'}>
      <g className={styles.minorGrid}>
        {getTicks(xMin, xMax, xCount * 5).map((value, index) => (
          <line key={index} x1={x(value)} x2={x(value)} y1={top} y2={bottom} />
        ))}
        {getTicks(yMin, yMax, yCount * 5).map((value, index) => (
          <line key={index} x1={left} x2={right} y1={y(value)} y2={y(value)} />
        ))}
      </g>
      <g className={styles.majorGrid}>
        {xTicks.map((value, index) => <line key={index} x1={x(value)} x2={x(value)} y1={top} y2={bottom} />)}
        {yTicks.map((value, index) => <line key={index} x1={left} x2={right} y1={y(value)} y2={y(value)} />)}
      </g>
      <g className={styles.axes}>
        <path d={'M ' + left + ' ' + xAxis + ' H ' + right + ' l -5 -3 m 5 3 l -5 3'} />
        <path d={'M ' + yAxis + ' ' + bottom + ' V ' + top + ' l -3 5 m 3 -5 l 3 5'} />
      </g>
      {series.map(({ id, color, segments }) => (
        <g key={id} data-series={id} stroke={color} fill={color} className={styles.series}>
          {segments.map((segment, index) => segment.length === 1
            ? <circle key={index} cx={x(segment[0].x)} cy={y(segment[0].y)} r="2.5" />
            : <polyline key={index} points={segment.map((point) => [x(point.x), y(point.y)].join(',')).join(' ')} />)}
        </g>
      ))}
      <g className={styles.axisLabels}>
        {xTicks.map((value, index) => (
          <text key={index} x={x(value)} y={xLabelY} textAnchor="middle">{tickLabel(value)}</text>
        ))}
        {yTicks.filter((value) => value !== 0).map((value, index) => (
          <text key={index} x={yLabelX} y={y(value) + 4} textAnchor="end">{tickLabel(value)}</text>
        ))}
        <text x={right + 9} y={xAxis + 4}>x</text>
        <text x={yAxis + 8} y={top - 6}>y</text>
      </g>
    </svg>
  )
}
