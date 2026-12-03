import { useSyncExternalStore, type MouseEvent } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export function useReaderRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return new URLSearchParams(hash.split('?')[1])
}

export function readerLink(changes: Record<string, string>) {
  const params = new URLSearchParams(window.location.hash.split('?')[1])
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  return '#mistakes' + (params.size ? '?' + params : '')
}

export function notebookOrigin(hash = typeof window === 'undefined' ? '' : window.location.hash) {
  const source = hash.startsWith('#knowledge?')
    ? new URLSearchParams(hash.slice('#knowledge?'.length)).get('from') ?? '' : hash
  if (!source.startsWith('#mistakes?')) return ''
  return new URLSearchParams(source.slice('#mistakes?'.length)).get('item') ? source : ''
}

export function withNotebookOrigin(link: string) {
  const origin = notebookOrigin()
  return origin ? link + (link.includes('?') ? '&' : '?') + new URLSearchParams({ from: origin }) : link
}

function plainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0
}

export function visitKnowledge(event: MouseEvent<HTMLAnchorElement>) {
  if (!plainClick(event)) return
  event.preventDefault()
  window.history.pushState({ previousReader: window.location.hash }, '', event.currentTarget.hash)
  window.dispatchEvent(new Event('hashchange'))
}

export function backToReader(event: MouseEvent<HTMLAnchorElement>) {
  if (plainClick(event) && window.history.state?.previousReader === event.currentTarget.hash) {
    event.preventDefault()
    window.history.back()
  }
}

export function replaceRoute(changes: Record<string, string>) {
  window.history.replaceState(window.history.state, '', readerLink(changes))
  window.dispatchEvent(new Event('hashchange'))
}

export function openReader(id: string) {
  window.history.replaceState({ ...window.history.state, notebookScroll: window.scrollY }, '')
  window.history.pushState({ fromNotebook: true }, '', readerLink({ item: id, all: '' }))
  window.dispatchEvent(new Event('hashchange'))
}

export function returnToList() {
  if (window.history.state?.fromNotebook) window.history.back()
  else replaceRoute({ item: '', all: '' })
}

export function readSetting(storage: Storage, key: string) {
  try { return storage.getItem('mistakes.' + key) } catch { return null }
}

export function saveSetting(storage: Storage, key: string, value: string | null) {
  try {
    if (value === null) storage.removeItem('mistakes.' + key)
    else storage.setItem('mistakes.' + key, value)
  } catch { /* Reading remains available when storage is full or disabled. */ }
}
