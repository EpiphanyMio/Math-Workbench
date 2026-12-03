import type { MistakesViewProps } from './view-props'

export function TopicOptions({ notebook, excluded = [] }: { notebook: MistakesViewProps; excluded?: string[] }) {
  return <>{notebook.index.flatMap(chapter => chapter.sections.map(section => {
    const ids = [...section.topicIds].filter(id => !excluded.includes(id))
    return ids.length ? <optgroup key={section.id} label={chapter.title + ' · ' + section.title}>
      {ids.map(id => <option key={id} value={id}>{notebook.topicLabels.get(id)}</option>)}
    </optgroup> : null
  }))}</>
}
