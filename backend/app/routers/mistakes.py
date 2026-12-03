from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from ..mistake_store import database, read_entries, set_tags, set_topics, topic_catalog

router = APIRouter(prefix="/mistakes", tags=["mistakes"])
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Status = Literal["pending", "reviewed"]


class Changes(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str | None = None
    question: Text | None = None
    reason: str | None = None
    solution: Text | None = None
    status: Status | None = None
    topicIds: list[Text] | None = None
    tags: list[Text] | None = None
    knowledgeIds: list[int] | None = None
    topicId: Text | None = None  # Existing single-topic clients.


class NewMistake(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: Text
    solution: Text
    title: str = ""
    reason: str = ""
    status: Status = "pending"
    topicIds: list[Text] = Field(default_factory=list)
    tags: list[Text] = Field(default_factory=list)
    knowledgeIds: list[int] = Field(default_factory=list)
    topicId: Text | None = None  # Existing single-topic clients.


class MistakeRecord(BaseModel):
    id: str
    title: str
    question: str
    solution: str
    reason: str
    topicIds: list[str]
    tags: list[str]
    knowledgeIds: list[int]
    topicId: str | None
    status: Status


class TopicOption(BaseModel):
    id: str
    title: str
    keywords: list[str]


def selected_topics(body, current):
    fields = body.model_fields_set
    if "topicIds" in fields and "topicId" in fields:
        raise HTTPException(422, "请只提供 topicIds 或 topicId 中的一个。")
    if "topicId" in fields:
        topics = [body.topicId]
    elif "topicIds" in fields:
        topics = body.topicIds
    else:
        return current
    if topics is None or None in topics:
        raise HTTPException(422, "请使用空数组清空知识点。")
    selected = list(dict.fromkeys(topics))
    if set(selected) - set(current) - {t["id"] for t in topic_catalog()}:
        raise HTTPException(422, "所选知识点已不在目录中，请刷新后重新选择。")
    return selected


@router.get("/topics", response_model=list[TopicOption])
def topics():
    return topic_catalog()


class KnowledgeOption(BaseModel):
    id: int
    title: str
    frontendLinkId: str | None


@router.get("/knowledge", response_model=list[KnowledgeOption])
def knowledge_options():
    with database() as db:
        return [dict(row) for row in db.execute("""
            SELECT id, title, frontend_link_id AS frontendLinkId
            FROM knowledge_table WHERE TRIM(title) <> '' ORDER BY id
        """)]


def set_knowledge(db, entry_id, ids):
    if ids is None:
        raise HTTPException(422, "请使用空数组清空关联知识。")
    valid = {row[0] for row in db.execute("SELECT id FROM knowledge_table WHERE TRIM(title) <> ''")}
    if set(ids) - valid:
        raise HTTPException(422, "所选关联知识不存在，请重新选择。")
    db.execute("DELETE FROM knowledge_mistake_relation_table WHERE mistake_id=?", (entry_id,))
    db.executemany("""
        INSERT INTO knowledge_mistake_relation_table (mistake_id, knowledge_id) VALUES (?,?)
    """, [(entry_id, knowledge_id) for knowledge_id in dict.fromkeys(ids)])


@router.get("", response_model=list[MistakeRecord])
def list_mistakes(topicId: str | None = None, tag: str | None = None):
    with database() as db:
        return read_entries(db, topic_id=topicId, tag=tag)


@router.post("", status_code=201, response_model=MistakeRecord)
def create_mistake(body: NewMistake, response: Response,
                   idempotency_key: Annotated[UUID | None, Header()] = None):
    title = body.title or body.question.splitlines()[0][:60]
    with database(write=True) as db:
        if idempotency_key is not None:
            key = str(idempotency_key)
            saved = db.execute("SELECT mistake_id FROM mistake_creation_keys WHERE request_key=?", (key,)).fetchone()
            if saved:
                existing = read_entries(db, entry_id=saved["mistake_id"])
                if not existing:
                    raise HTTPException(410, "该草稿对应的错题已被删除。请重新新建。")
                response.status_code = 200
                return existing[0]
        topic_ids = selected_topics(body, [])
        entry_id = str(db.execute(
            "INSERT INTO mistake_table (title, solution, reason) VALUES (?,?,?)",
            (title, body.solution, body.reason or None),
        ).lastrowid)
        db.execute("INSERT INTO mistake_details VALUES (?,?,?)", (entry_id, body.question, body.status))
        if idempotency_key is not None:
            db.execute("INSERT INTO mistake_creation_keys VALUES (?,?)", (key, entry_id))
        set_topics(db, entry_id, topic_ids)
        set_tags(db, entry_id, body.tags)
        set_knowledge(db, entry_id, body.knowledgeIds)
        return read_entries(db, entry_id=entry_id)[0]


@router.patch("/{entry_id}", response_model=MistakeRecord)
def update_mistake(entry_id: str, body: Changes):
    with database(write=True) as db:
        entries = read_entries(db, entry_id=entry_id)
        if not entries:
            raise HTTPException(404, "这条错题不存在。")
        entry = entries[0]
        changes = body.model_dump(exclude_unset=True, exclude={"topicIds", "topicId", "tags", "knowledgeIds"})
        if any(value is None for value in changes.values()):
            raise HTTPException(422, "请提供有效的字段值。")
        entry.update(changes)
        entry["title"] = entry["title"] or entry["question"].splitlines()[0][:60]
        topics = selected_topics(body, entry["topicIds"])
        db.execute("""UPDATE mistake_table SET title=:title, reason=NULLIF(:reason, ''),
                   solution=:solution WHERE id=:id""", entry)
        db.execute("""
            INSERT INTO mistake_details (id, question, status) VALUES (:id, :question, :status)
            ON CONFLICT(id) DO UPDATE SET question=excluded.question, status=excluded.status
        """, entry)
        if topics != entry["topicIds"]:
            set_topics(db, entry_id, topics)
        if "tags" in body.model_fields_set:
            if body.tags is None:
                raise HTTPException(422, "请使用空数组清空标签。")
            set_tags(db, entry_id, body.tags)
        if "knowledgeIds" in body.model_fields_set:
            set_knowledge(db, entry_id, body.knowledgeIds)
        return read_entries(db, entry_id=entry_id)[0]


@router.delete("/{entry_id}", status_code=204)
def delete_mistake(entry_id: str):
    with database(write=True) as db:
        # Existing link tables may use a foreign key without ON DELETE CASCADE.
        db.execute("DELETE FROM knowledge_mistake_relation_table WHERE mistake_id=?", (entry_id,))
        if db.execute("DELETE FROM mistake_table WHERE id=?", (entry_id,)).rowcount == 0:
            raise HTTPException(404, "这条错题不存在。")
    return Response(status_code=204)

class NoteAnchor(BaseModel):
    field: Literal["question", "reason", "solution"]
    start: int = Field(ge=0)
    quote: Annotated[str, StringConstraints(min_length=1)]


class NoteBody(BaseModel):
    body: Text
    anchor: NoteAnchor | None = None


class NoteRecord(NoteBody):
    id: str


def require_mistake(db, entry_id: str):
    if not db.execute("SELECT 1 FROM mistake_table WHERE id=?", (entry_id,)).fetchone():
        raise HTTPException(404, "这条错题不存在。")


@router.get("/{entry_id}/notes", response_model=list[NoteRecord])
def list_notes(entry_id: str):
    with database() as db:
        require_mistake(db, entry_id)
        rows = db.execute("SELECT * FROM mistake_notes WHERE mistake_id=? ORDER BY rowid", (entry_id,))
        return [NoteRecord(id=row["id"], body=row["body"], anchor=NoteAnchor(
            field=row["field"], start=row["start"], quote=row["quote"]) if row["field"] else None)
            for row in rows]


@router.put("/{entry_id}/notes/{note_id}", response_model=NoteRecord)
def save_note(entry_id: str, note_id: UUID, note: NoteBody):
    anchor = note.anchor
    with database(write=True) as db:
        require_mistake(db, entry_id)
        db.execute("""
            INSERT INTO mistake_notes (mistake_id,id,body,field,start,quote) VALUES (?,?,?,?,?,?)
            ON CONFLICT(mistake_id,id) DO UPDATE SET
                body=excluded.body, field=excluded.field, start=excluded.start, quote=excluded.quote
        """, (entry_id, str(note_id), note.body, anchor.field if anchor else None,
              anchor.start if anchor else None, anchor.quote if anchor else None))
    return NoteRecord(id=str(note_id), body=note.body, anchor=anchor)


@router.delete("/{entry_id}/notes/{note_id}", status_code=204)
def delete_note(entry_id: str, note_id: UUID):
    with database(write=True) as db:
        if not db.execute("DELETE FROM mistake_notes WHERE mistake_id=? AND id=?",
                          (entry_id, str(note_id))).rowcount:
            raise HTTPException(404, "这条批注不存在。")
    return Response(status_code=204)
