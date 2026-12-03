import type { Point } from './api'
import styles from './view.module.css'

export function DemoGraph({ segments, xMin, xMax }: {
  segments: Point[][]
  xMin: number
  xMax: number
}) {
  const values = segments.flatMap((segment) => segment.map(({ y }) => y))
  const yMin = Math.min(0, ...values)
  const yMax = Math.max(0, ...values)
  const scaleX = (x: number) => 48 + 540 * ((x - xMin) / (xMax - xMin))
  const scaleY = (y: number) => 16 + (yMax === yMin ? 135 : 270 * ((yMax - y) / (yMax - yMin)))
  const ticks = Array.from({ length: 5 }, (_, index) => index / 4)
  const label = (value: number) => Number(value.toPrecision(4)).toString()

  return (
    <svg className={styles.demoGraph} viewBox="0 0 640 320" role="img" aria-label="函数图像">
      {ticks.map((fraction) => {
        const x = xMin + fraction * (xMax - xMin)
        const y = yMax === yMin ? 1 - fraction * 2 : yMax - fraction * (yMax - yMin)
        const horizontal = 16 + fraction * 270
        return (
          <g key={fraction}>
            <path className={styles.gridLine} d={`M ${scaleX(x)} 16 V 286 M 48 ${horizontal} H 588`} />
            <text x={scaleX(x)} y="307" textAnchor="middle">{label(x)}</text>
            <text x="42" y={horizontal + 4} textAnchor="end">{label(y)}</text>
          </g>
        )
      })}
      <path className={styles.axis} d={`M 48 ${scaleY(0)} H 588`} />
      {xMin <= 0 && xMax >= 0 && <path className={styles.axis} d={`M ${scaleX(0)} 16 V 286`} />}
      {segments.map((segment, index) => segment.length === 1
        ? <circle key={index} className={styles.point} cx={scaleX(segment[0].x)} cy={scaleY(segment[0].y)} r="3" />
        : <polyline key={index} className={styles.curve}
            points={segment.map(({ x, y }) => `${scaleX(x)},${scaleY(y)}`).join(' ')} />)}
    </svg>
  )
}
