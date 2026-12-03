import aliases from '../../../../shared/mistake-topics.json'
import samples from './samples.json'
import { knowledgeMockApi, mockChapters, mockTopicContent } from '../knowledge/mock'
import type { Mistake, MistakeInput, MistakesApi, Note } from './api'

const keywords = new Map(aliases.map(topic => [topic.id, topic.keywords]))
const demoTopics = mockChapters.flatMap(chapter => chapter.sections.flatMap(section => section.topics
  .filter(mockTopicContent).map(topic => ({ id: topic.id, title: topic.title, keywords: keywords.get(topic.id) ?? [] }))))
const availableIds = new Set(demoTopics.map(topic => topic.id))

function makeEntry(id: string, input: MistakeInput, previous?: Mistake): Mistake {
  if (input.topicId !== undefined && input.topicIds !== undefined) throw new Error('请只提供一种知识点字段。')
  const topicIds = [...new Set(input.topicIds ?? (input.topicId ? [input.topicId] : previous?.topicIds ?? []))]
  if (topicIds.some(id => !availableIds.has(id) && !previous?.topicIds.includes(id))) throw new Error('所选知识点不存在。')
  const question = input.question.trim()
  const solution = input.solution.trim()
  if (!question || !solution) throw new Error('请填写题目和正确答案。')
  const tags = [...new Set((input.tags ?? []).map(tag => tag.trim()).filter(Boolean))]
  return { id, question, solution, tags, knowledgeIds: input.knowledgeIds ?? [], title: input.title?.trim() || question.split('\n')[0].slice(0, 60),
    reason: input.reason?.trim() ?? '', status: input.status ?? 'pending', topicIds, topicId: topicIds[0] ?? null }
}

let entries: Mistake[] = [
  ...samples.map((sample, index) => makeEntry('sample-' + (index + 1), sample)),
  makeEntry('demo-1', { title: '分段函数在连接点是否连续？', topicIds: ['continuity'], tags: ['条件遗漏'],
    question: '设 $f(x)=|x|$，判断它在零点的连续性。', reason: '只计算了单侧极限。',
    solution: '左右极限都等于函数值 $f(0)=0$，因此在零点连续。' }),
  makeEntry('demo-2', { title: '求导时漏乘内层函数的导数', topicIds: ['chain-rule'], tags: ['计算失误'],
    question: '求 $y=\\sin(x^2)$ 的导数。', reason: '漏乘了内层函数的导数。',
    solution: '由链式法则，$y\'=2x\\cos(x^2)$。', status: 'reviewed' }),
]

const creationKeys = new Map<string, string>()

function readNotes(id: string): Note[] {
  return JSON.parse(localStorage.getItem('mistakes.demo.notes.' + id) || '[]')
}

export const mistakesMockApi: MistakesApi = {
  async knowledgeOptions() { return [] },
  chapters: knowledgeMockApi.listChapters,
  async notes(id) { return readNotes(id) },
  async saveNote(id, note) {
    const notes = readNotes(id)
    const updated = notes.some(item => item.id === note.id)
      ? notes.map(item => item.id === note.id ? note : item) : [...notes, note]
    localStorage.setItem('mistakes.demo.notes.' + id, JSON.stringify(updated))
    return note
  },
  async deleteNote(id, noteId) {
    localStorage.setItem('mistakes.demo.notes.' + id, JSON.stringify(readNotes(id).filter(item => item.id !== noteId)))
  },
  async topics() { return demoTopics },
  async list(topicId) { return topicId ? entries.filter(e => e.topicIds.includes(topicId)) : [...entries] },
  async create(input, key) {
    if (key && creationKeys.has(key)) {
      const existing = entries.find(item => item.id === creationKeys.get(key))
      if (!existing) throw new Error('该草稿对应的错题已被删除。请重新新建。')
      return existing
    }
    const entry = makeEntry(crypto.randomUUID(), input)
    entries = [entry, ...entries]
    if (key) creationKeys.set(key, entry.id)
    return entry
  },
  async update(id, changes) {
    const previous = entries.find(e => e.id === id)
    if (!previous) throw new Error('这条错题不存在。')
    const { topicIds: _ids, topicId: _first, ...fields } = previous
    const updated = makeEntry(id, { ...fields, ...changes }, previous)
    entries = entries.map(e => e.id === id ? updated : e)
    return updated
  },
  async remove(id) {
    if (!entries.some(e => e.id === id)) throw new Error('这条错题不存在。')
    localStorage.removeItem('mistakes.demo.notes.' + id)
    entries = entries.filter(e => e.id !== id)
  },
}
