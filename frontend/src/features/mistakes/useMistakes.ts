import { useEffect, useMemo, useRef, useState } from 'react'
import type { Mistake, MistakeDraft, MistakesApi } from './api'
import { MathText } from './MathText'
import { replaceRoute, useReaderRoute } from './readerRoute'

function blankDraft(): MistakeDraft {
  return { question: '', reason: '', solution: '', knowledgeIds: [] }
}

type Editor = { id?: string; key: string; draft: MistakeDraft }

function message(error: unknown) {
  return error instanceof Error ? error.message : '请求失败，请重试。'
}

function normalized(text: string) {
  return text.normalize('NFKC').trim().toLowerCase()
}

export function useMistakes(api: MistakesApi) {
  const [entries, setEntries] = useState<Mistake[]>()
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const attemptedCreate = useRef(false)
  const route = useReaderRoute()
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
    api.list(undefined, controller.signal).then(
      items => {
        if (!controller.signal.aborted) setEntries(items)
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
    const draft = entry ? { question: entry.question, reason: entry.reason, solution: entry.solution,
      knowledgeIds: entry.knowledgeIds } : blankDraft()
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
        if (retry && (entry.question !== draft.question.trim() ||
            entry.reason !== draft.reason.trim() || entry.solution !== draft.solution.trim() ||
            entry.knowledgeIds.length !== draft.knowledgeIds.length ||
            draft.knowledgeIds.some(id => !entry.knowledgeIds.includes(id)))) {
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

  const mistakes = useMemo(() => {
    const terms = normalized(query).split(/\s+/).filter(Boolean)
    return entries?.filter(entry => {
      const text = normalized([entry.question, entry.reason, entry.solution].join('\n'))
      return (!pendingOnly || entry.status === 'pending') && terms.every(term => text.includes(term))
    })
  }, [entries, query, pendingOnly])
  return {
    api, entries, route, mistakes, query, loading: !entries && !loadError, error: error || loadError || undefined, busy,
    pendingOnly, onPendingOnly: (enabled: boolean) => replaceRoute({ pending: enabled ? '1' : '' }),
    onRetryLoad: () => { if (!writing.current) setReloadKey(key => key + 1) },
    editor, onStartEdit: startEdit, onDraftChange: changeDraft, onSave: save,
    onCancelEdit: () => { if (!writing.current) { setEditor(null); setError('') } },
    MathText,
    onSetReviewed: (id: string, reviewed: boolean) => write(async () => {
      replace(await api.update(id, { status: reviewed ? 'reviewed' : 'pending' }))
    }),
    onDelete: remove,
  }
}
