import { useEffect, useRef, useState } from 'react'
import type { Mistake, MistakeDraft, MistakesApi, MistakeTopic } from './api'
import { MathText } from './MathText'

function blankDraft(): MistakeDraft {
  return { title: '', question: '', reason: '', solution: '', topicIds: [], tags: [] }
}

type Redo = { id: string; scratch: string; revealed: boolean }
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
  const [topics, setTopics] = useState<MistakeTopic[]>([])
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const attemptedCreate = useRef(false)
  const [topicFilter, setTopicFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [pendingOnly, setPendingOnly] = useState(false)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [answers, setAnswers] = useState<string[]>([])
  const [redo, setRedo] = useState<Redo | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    setEntries(undefined)
    Promise.all([api.list(undefined, controller.signal), api.topics(controller.signal)]).then(
      ([items, catalog]) => {
        if (!controller.signal.aborted) { setEntries(items); setTopics(catalog) }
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
        setTagFilter('')
        setTopicFilter('')
      }
      setEditor(null)
    })
  }

  function remove(id: string) {
    return write(async () => {
      await api.remove(id)
      setEntries(items => items?.filter(item => item.id !== id))
      setAnswers(current => current.filter(item => item !== id))
      setRedo(current => current?.id === id ? null : current)
      setEditor(current => current?.id === id ? null : current)
    })
  }

  const mistakes = entries?.filter(entry =>
    (!topicFilter || entry.topicIds.includes(topicFilter)) &&
    (!tagFilter || entry.tags.includes(tagFilter)) && (!pendingOnly || entry.status === 'pending'))
  const suggestions = editor ? recommendTopics(editor.draft, topics) : []
  return {
    mistakes, topics, loading: !entries && !loadError, error: error || loadError || undefined, busy,
    topicFilter, pendingOnly, onTopicFilter: setTopicFilter, onPendingOnly: setPendingOnly,
    tags: [...new Set(entries?.flatMap(entry => entry.tags))].sort(),
    tagFilter, onTagFilter: setTagFilter,
    onRetryLoad: () => { if (!writing.current) setReloadKey(key => key + 1) },
    editor, onStartEdit: startEdit, onDraftChange: changeDraft, onSave: save,
    onCancelEdit: () => { if (!writing.current) { setEditor(null); setError('') } },
    suggestions,
    onAcceptSuggestions: () => {
      if (editor) changeDraft({ topicIds: [...new Set([...editor.draft.topicIds, ...suggestions.map(t => t.id)])] })
    },
    onSetTopics: (ids: string[]) => changeDraft({ topicIds: [...new Set(ids)] }),
    MathText, answerIds: answers,
    onToggleAnswer: (id: string) => setAnswers(current => current.includes(id)
      ? current.filter(item => item !== id) : [...current, id]),
    onSetReviewed: (id: string, reviewed: boolean) => write(async () => {
      replace(await api.update(id, { status: reviewed ? 'reviewed' : 'pending' }))
    }),
    onDelete: remove,
    redo, redoMistake: redo ? entries?.find(item => item.id === redo.id) : undefined,
    onStartRedo: (id: string) => {
      if (!writing.current && entries?.some(item => item.id === id)) {
        setError('')
        setRedo({ id, scratch: '', revealed: false })
      }
    },
    onScratchChange: (scratch: string) => setRedo(current => current && { ...current, scratch }),
    onRevealRedo: () => setRedo(current => current && { ...current, revealed: true }),
    onKeep: () => { if (!writing.current) { setRedo(null); setError('') } },
    onFinishRedoDelete: () => { if (redo?.revealed) return remove(redo.id) },
  }
}
