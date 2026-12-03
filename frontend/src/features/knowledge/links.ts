import type { Chapter, Section } from './api'

export function knowledgeLinks(chapters: Chapter[] = []) {
  return chapters.flatMap(chapter => chapter.sections.map(section => sectionLinks(chapter, section)))
}

function sectionLinks(chapter: Chapter, section: Section) {
  const slug = chapter.number && section.number ? `ch${chapter.number}-sec-${section.number}` : section.id
  let theoremNumber = 0
  let topicNumber = 0
  const topics = new Map(section.topics.map(topic => [
    topic.id,
    topic.kind === '定理' ? `${slug}-theorem-${++theoremNumber}` : `${slug}-topic-${++topicNumber}`,
  ]))
  return { section, slug, topics }
}
