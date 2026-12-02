import type { Chapter, Mistake, WorkbenchApi } from './contracts'

const chapters: Chapter[] = [
  { id: 'limits', title: '极限与连续', topics: [
    { id: 'sequence-limit', title: '数列的极限', kind: '概念', summary: '从数列的变化趋势出发，理解极限的定义和量词顺序。' },
    { id: 'continuity', title: '函数的连续性', kind: '概念', summary: '比较函数在一点的极限和该点的函数值。' },
  ] },
  { id: 'derivatives', title: '导数与微分', topics: [
    { id: 'derivative', title: '导数的定义', kind: '概念', summary: '用差商的极限描述函数的瞬时变化率。' },
    { id: 'chain-rule', title: '复合函数求导法则', kind: '定理', summary: '按复合函数的层次分别求导，再将导数相乘。' },
  ] },
  { id: 'integrals', title: '积分与应用', topics: [
    { id: 'definite-integral', title: '定积分的几何意义', kind: '例题', summary: '借助图像区分带符号的面积和几何面积。' },
  ] },
]

let mistakes: Mistake[] = [
  { id: 'demo-1', title: '分段函数在连接点是否连续？', topicId: 'continuity', question: '判断分段函数在连接点的连续性。', reason: '只计算了单侧极限。', solution: '比较左右极限与连接点的函数值。', status: 'pending' },
  { id: 'demo-2', title: '求导时漏乘内层函数的导数', topicId: 'chain-rule', question: '求复合函数的导数。', reason: '只求了外层函数的导数。', solution: '应用链式法则，乘以内层函数的导数。', status: 'reviewed' },
]

const demoFunctions = {
  'sin(x)': Math.sin,
  'cos(x)': Math.cos,
  'x^2': (x: number) => x * x,
}

export const mockApi: WorkbenchApi = {
  plot: {
    async sample({ expression, xMin, xMax, sampleCount }) {
      const fn = Object.hasOwn(demoFunctions, expression)
        ? demoFunctions[expression as keyof typeof demoFunctions]
        : undefined
      if (!fn) throw new Error('演示模式支持 sin(x)、cos(x) 和 x^2。')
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
  },
  knowledge: { async listChapters() { return chapters } },
  mistakes: {
    async list(topicId) {
      return topicId ? mistakes.filter((entry) => entry.topicId === topicId) : mistakes
    },
    async create(input) {
      const entry = { ...input, id: crypto.randomUUID() }
      mistakes = [entry, ...mistakes]
      return entry
    },
    async update(id, input) {
      const current = mistakes.find((entry) => entry.id === id)
      if (!current) throw new Error('这条错题不存在。')
      const updated = { ...current, ...input }
      mistakes = mistakes.map((entry) => entry.id === id ? updated : entry)
      return updated
    },
    async remove(id) {
      if (!mistakes.some((entry) => entry.id === id)) throw new Error('这条错题不存在。')
      mistakes = mistakes.filter((entry) => entry.id !== id)
    },
  },
}
