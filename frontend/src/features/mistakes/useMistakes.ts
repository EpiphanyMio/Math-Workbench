import { useEffect, useMemo, useRef, useState } from 'react'
import type { Mistake, MistakeDraft, MistakesApi, MistakeTopic, NotebookChapter } from './api'
import { chapterIndex, groupMistakes, searchIndex } from './chapterIndex'
import { MathText } from './MathText'
import { replaceRoute, useReaderRoute } from './readerRoute'

function blankDraft(): MistakeDraft {
  return { title: '', question: '', reason: '', solution: '', topicIds: [], tags: [] }
}

type Editor = { id?: string; key: string; draft: MistakeDraft }

function message(error: unknown) {
  return error instanceof Error ? error.message : '请求失败，请重试。'
}

function normalized(text: string) {
  return text.normalize('NFKC').trim().toLowerCase()
}

export function recommendTopics(draft: MistakeDraft, topics: MistakeTopic[]) {
  const text = normalized([draft.title, draft.question, draft.reason, draft.solution].join('\n'))
  return topics.filter(topic => [topic.title, ...topic.keywords].some(keyword => {
    const token = normalized(keyword)
    return token.length > 0 && text.includes(token)
  }))
}

export function useMistakes(api: MistakesApi) {
  const [entries, setEntries] = useState<Mistake[]>()
  const [chapters, setChapters] = useState<NotebookChapter[]>([])
  const [topics, setTopics] = useState<MistakeTopic[]>([])
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const attemptedCreate = useRef(false)
  const route = useReaderRoute()
  const topicFilter = route.get('topic') || ''
  const tagFilter = route.get('tag') || ''
  const query = route.get('q') || ''
  const pendingOnly = route.has('pending')
  const [editor, setEditor] = useState<Editor | null>(null)

  const currentId = route.get('item')
  useEffect(() => {
    setEditor(null)
    setError('')
  }, [currentId])

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    setEntries(undefined)
    Promise.all([api.list(undefined, controller.signal), api.topics(controller.signal), api.chapters(controller.signal)]).then(
      ([items, catalog, directory]) => {
        if (!controller.signal.aborted) { setEntries(items); setTopics(catalog); setChapters(directory) }
      },
      cause => { if (!controller.signal.aborted) setLoadError(message(cause)) },
    )
    return () => controller.abort()
  }, [api, reloadKey])

  async function write(operation: () => Promise<void>) {
    if (writing.current || !entries) return
    writing.current = true
    setBusy(true)
    setError('')
    try {
      await operation()
      return true
    } catch (cause) {
      setError(message(cause))
    } finally {
      writing.current = false
      setBusy(false)
    }
  }

  function replace(entry: Mistake) {
    setEntries(items => items?.map(item => item.id === entry.id ? entry : item))
  }

  function startEdit(id?: string) {
    if (writing.current) return
    const entry = entries?.find(item => item.id === id)
    if (id && !entry) return
    const draft = entry ? { title: entry.title, question: entry.question, reason: entry.reason,
      solution: entry.solution, topicIds: [...entry.topicIds], tags: [...entry.tags] } : blankDraft()
    setError('')
    attemptedCreate.current = false
    setEditor({ id, key: crypto.randomUUID(), draft })
  }

  function changeDraft(change: Partial<MistakeDraft>) {
    if (!writing.current) setEditor(current => current && { ...current, draft: { ...current.draft, ...change } })
  }

  async function save() {
    if (!editor || writing.current) return
    if (!editor.draft.question.trim() || !editor.draft.solution.trim()) {
      setError('请填写题目和正确答案。')
      return
    }
    await write(async () => {
      if (editor.id) replace(await api.update(editor.id, editor.draft))
      else {
        const retry = attemptedCreate.current
        attemptedCreate.current = true
        let entry = await api.create(editor.draft, editor.key)
        // Reconcile edits made before a retry with the one persisted record.
        const draft = editor.draft
        const title = draft.title.trim() || draft.question.trim().split('\n')[0].slice(0, 60)
        if (retry && (entry.title !== title || entry.question !== draft.question.trim() ||
            entry.reason !== draft.reason.trim() || entry.solution !== draft.solution.trim() ||
            JSON.stringify(entry.topicIds) !== JSON.stringify(draft.topicIds) ||
            JSON.stringify(entry.tags) !== JSON.stringify(draft.tags))) {
          entry = await api.update(entry.id, editor.draft)
        }
        setEntries(items => [entry, ...(items ?? []).filter(item => item.id !== entry.id)])
        replaceRoute({ tag: '', topic: '', q: '' })
      }
      setEditor(null)
    })
  }

  function remove(id: string) {
    return write(async () => {
      await api.remove(id)
      setEntries(items => items?.filter(item => item.id !== id))
      setEditor(current => current?.id === id ? null : current)
    })
  }

  const index = useMemo(() => chapterIndex(chapters, topics), [chapters, topics])
  const topicLabels = useMemo(() => {
    const names = new Map(topics.map(topic => [topic.id, topic.title]))
    const seen = new Set<string>(), duplicates = new Set<string>()
    for (const { title } of topics) {
      if (seen.has(title)) duplicates.add(title)
      seen.add(title)
    }
    for (const chapter of index) for (const section of chapter.sections) for (const id of section.topicIds) {
      const title = names.get(id)
      if (title && duplicates.has(title)) names.set(id, title + '（' + section.title + '）')
    }
    return names
  }, [topics, index])
  const documents = useMemo(() => searchIndex(entries ?? [], topics, index), [entries, topics, index])
  const mistakes = useMemo(() => {
    const terms = normalized(query).split(/\s+/).filter(Boolean)
    return entries?.filter(entry =>
      (!topicFilter || entry.topicIds.includes(topicFilter)) && (!tagFilter || entry.tags.includes(tagFilter)) &&
      (!pendingOnly || entry.status === 'pending') && terms.every(term => documents.get(entry.id)?.includes(term)))
  }, [entries, query, topicFilter, tagFilter, pendingOnly, documents])
  const groups = useMemo(() => groupMistakes(mistakes ?? [], index), [mistakes, index])
  const suggestions = editor ? recommendTopics(editor.draft, topics) : []
  return {
    api, entries, route, mistakes, groups, query, topics, chapters, index, topicLabels, loading: !entries && !loadError, error: error || loadError || undefined, busy,
    topicFilter, pendingOnly, onTopicFilter: (topic: string) => replaceRoute({ topic }),
    onPendingOnly: (enabled: boolean) => replaceRoute({ pending: enabled ? '1' : '' }),
    tags: [...new Set(entries?.flatMap(entry => entry.tags))].sort(),
    tagFilter, onTagFilter: (tag: string) => replaceRoute({ tag }),
    onRetryLoad: () => { if (!writing.current) setReloadKey(key => key + 1) },
    editor, onStartEdit: startEdit, onDraftChange: changeDraft, onSave: save,
    onCancelEdit: () => { if (!writing.current) { setEditor(null); setError('') } },
    suggestions,
    onAcceptSuggestions: () => {
      if (editor) changeDraft({ topicIds: [...new Set([...editor.draft.topicIds, ...suggestions.map(t => t.id)])] })
    },
    onSetTopics: (ids: string[]) => changeDraft({ topicIds: [...new Set(ids)] }),
    MathText,
    onSetReviewed: (id: string, reviewed: boolean) => write(async () => {
      replace(await api.update(id, { status: reviewed ? 'reviewed' : 'pending' }))
    }),
    onDelete: remove,
  }
}
