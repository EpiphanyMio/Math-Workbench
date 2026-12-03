import type { PlotApi } from './api'

const demoFunctions = {
  [String.raw`\sin(x)`]: Math.sin,
  [String.raw`\cos(x)`]: Math.cos,
  'x^{2}': (x: number) => x * x,
  'sin(x)': Math.sin,
  'cos(x)': Math.cos,
  'x^2': (x: number) => x * x,
}

export const plotMockApi: PlotApi = {
  async sample({ expression, xMin, xMax, sampleCount }) {
    const fn = Object.hasOwn(demoFunctions, expression)
      ? demoFunctions[expression as keyof typeof demoFunctions]
      : undefined
    if (!fn) throw new Error(String.raw`演示模式支持 \sin(x)、\cos(x) 和 x^{2}。`)
    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin >= xMax) {
      throw new Error('请输入有效的横轴范围，下界须小于上界。')
    }
    if (!Number.isInteger(sampleCount) || sampleCount < 2 || sampleCount > 2000) {
      throw new Error('采样数须为 2–2000 的整数。')
    }
    const points = Array.from({ length: sampleCount }, (_, index) => {
      const x = xMin + (xMax - xMin) * index / (sampleCount - 1)
      return { x, y: fn(x) }
    })
    if (points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) {
      throw new Error('当前范围超出可绘制的数值范围。')
    }
    return { expression, segments: [points] }
  },
}
