import { MathText } from './MathText'

export function MistakeTitle({ title, question }: { title: string; question: string }) {
  const firstLine = question.split(/\r?\n/)[0]
  const automatic = title === Array.from(firstLine).slice(0, 60).join('') || title === firstLine.slice(0, 60)
  return <MathText text={automatic ? question : title} excerpt={automatic} inline />
}
