import type { Mistake, MistakesApi } from './api'

let mistakes: Mistake[] = [
  { id: 'demo-1', title: '分段函数在连接点是否连续？', topicId: 'continuity', question: '判断分段函数在连接点的连续性。', reason: '只计算了单侧极限。', solution: '比较左右极限与连接点的函数值。', status: 'pending' },
  { id: 'demo-2', title: '求导时漏乘内层函数的导数', topicId: 'chain-rule', question: '求复合函数的导数。', reason: '只求了外层函数的导数。', solution: '应用链式法则，乘以内层函数的导数。', status: 'reviewed' },
]

export const mistakesMockApi: MistakesApi = {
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
}
