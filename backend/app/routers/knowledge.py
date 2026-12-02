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


class SectionDetail(BaseModel):
    id: str
    title: str
    theorems: list[Theorem]


chapter_list = TypeAdapter(list[Chapter])


def load_chapters() -> list[Chapter]:
    return chapter_list.validate_json((DATA_DIR / "chapters.json").read_bytes())


def read_theorem(topic: Topic) -> Theorem:
    path = DATA_DIR / "theorems" / f"{topic.id}.md"
    try:
        content = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        content = None
    return Theorem(topicId=topic.id, title=topic.title, contentMarkdown=content)


@router.get("/chapters", response_model_exclude_none=True)
def list_chapters() -> list[Chapter]:
    return load_chapters()


@router.get("/sections/{section_id}")
def get_section(section_id: str) -> SectionDetail:
    for chapter in load_chapters():
        for section in chapter.sections:
            if section.id == section_id:
                return SectionDetail(
                    id=section.id,
                    title=section.title,
                    theorems=[read_theorem(topic) for topic in section.topics if topic.kind == "定理"],
                )
    raise HTTPException(status_code=404, detail="小节不存在")
