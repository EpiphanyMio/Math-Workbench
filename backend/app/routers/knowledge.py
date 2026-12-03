from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, TypeAdapter

router = APIRouter(prefix="/knowledge", tags=["knowledge"])
DATA_DIR = Path(__file__).resolve().parents[1] / "data" / "knowledge"


class DirectoryEntry(BaseModel):
    id: str
    title: str
    number: str | None = None


class Topic(DirectoryEntry):
    kind: Literal["概念", "定理", "例题"] | None = None
    summary: str | None = None


class Section(DirectoryEntry):
    topics: list[Topic]


class Chapter(DirectoryEntry):
    sections: list[Section]


class Theorem(BaseModel):
    topicId: str
    title: str
    contentMarkdown: str | None


class SectionNote(BaseModel):
    topicId: str
    title: str
    contentMarkdown: str


class SectionDetail(BaseModel):
    id: str
    title: str
    theorems: list[Theorem]
    notes: list[SectionNote]


chapter_list = TypeAdapter(list[Chapter])


def load_chapters() -> list[Chapter]:
    return chapter_list.validate_json((DATA_DIR / "chapters.json").read_bytes())


def read_markdown(directory: str, topic_id: str) -> str | None:
    path = DATA_DIR / directory / f"{topic_id}.md"
    try:
        content = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return None
    return content if content.strip() else None


def section_details(section: Section) -> SectionDetail:
    theorems = []
    notes = []
    for topic in section.topics:
        if topic.kind == "定理":
            content = read_markdown("theorems", topic.id)
            theorems.append(Theorem(topicId=topic.id, title=topic.title, contentMarkdown=content))
        elif content := read_markdown("topics", topic.id) or topic.summary:
            notes.append(SectionNote(topicId=topic.id, title=topic.title, contentMarkdown=content))
    return SectionDetail(id=section.id, title=section.title, theorems=theorems, notes=notes)


@router.get("/chapters", response_model_exclude_none=True)
def list_chapters() -> list[Chapter]:
    return load_chapters()


@router.get("/sections/{section_id}")
def get_section(section_id: str) -> SectionDetail:
    for chapter in load_chapters():
        for section in chapter.sections:
            if section.id == section_id:
                return section_details(section)
    raise HTTPException(status_code=404, detail="小节不存在")


@router.get("/topics/{topic_id}")
def get_topic(topic_id: str):
    for chapter in load_chapters():
        for section in chapter.sections:
            for topic in section.topics:
                if topic.id == topic_id:
                    directory = "theorems" if topic.kind == "定理" else "topics"
                    path = DATA_DIR / directory / f"{topic.id}.md"
                    content = path.read_text(encoding="utf-8") if path.is_file() else topic.summary
                    return {"id": topic.id, "title": topic.title, "chapter": chapter.title,
                            "section": section.title, "contentMarkdown": content}
    raise HTTPException(404, "教材目录中没有这个知识点。")
