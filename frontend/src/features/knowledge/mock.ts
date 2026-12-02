import type { Chapter, KnowledgeApi } from './api'

const chapters: Chapter[] = [
  { id: 'limits', title: '极限与连续', topics: [
    { id: 'sequence-limit', title: '数列的极限', kind: '概念', summary: '从数列的变化趋势出发，理解极限的定义和量词顺序。' },
    { id: 'continuity', title: '函数的连续性', kind: '概念', summary: '比较函数在一点的极限和该点的函数值。' },
  ] },
  { id: 'derivatives', title: '导数与微分', topics: [
    { id: 'derivative', title: '导数的定义', kind: '概念', summary: '用差商的极限描述函数的瞬时变化率。' },
    { id: 'chain-rule', title: '复合函数求导法则', kind: '定理', summary: '按复合函数的层次分别求导，再将导数相乘。' },
    { id: 'rolle-theorem', title: '罗尔定理', kind: '定理', summary: '闭区间连续、开区间可导且端点函数值相等时，至少有一个内点的导数为零。' },
    { id: 'lagrange-mean-value-theorem', title: '拉格朗日中值定理', kind: '定理', summary: '闭区间连续、开区间可导时，至少有一个内点的导数等于端点间的割线斜率。' },
  ] },
  { id: 'integrals', title: '积分与应用', topics: [
    { id: 'definite-integral', title: '定积分的几何意义', kind: '例题', summary: '借助图像区分带符号的面积和几何面积。' },
  ] },
]

export const knowledgeMockApi: KnowledgeApi = {
  async listChapters() { return chapters },
  async getTopic(id) {
    for (const chapter of chapters) {
      const topic = chapter.topics?.find(item => item.id === id)
      if (topic) return { ...topic, chapter: chapter.title, section: '', contentMarkdown: topic.summary ?? null }
    }
    throw new Error('教材目录中没有这个知识点。')
  },
}
