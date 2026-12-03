"""Single-user notebook storage and the replaceable course topic catalogue."""
import json
import os
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from .routers.knowledge import load_chapters, topic_content

BACKEND = Path(__file__).resolve().parents[1]
DEMO_TOPICS = BACKEND.parent / "shared" / "mistake-topics.json"


def topic_catalog():
    demo = json.loads(DEMO_TOPICS.read_text(encoding="utf-8"))
    aliases = {topic["id"]: topic["keywords"] for topic in demo}
    return [
        {"id": topic.id, "title": topic.title, "keywords": aliases.get(topic.id, [])}
        for chapter in load_chapters()
        for section in chapter.sections
        for topic in section.topics
        if topic_content(topic)
    ]


@contextmanager
def database(*, write=False):
    path = Path(os.environ.get("MISTAKES_DB_PATH", BACKEND.parent / "math-workbench-data.sqlite"))
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=10)) as db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript("""
            CREATE TABLE IF NOT EXISTS mistake_table (
                id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
                solution TEXT NOT NULL, reason TEXT
            );
            CREATE TABLE IF NOT EXISTS knowledge_table (
                id INTEGER PRIMARY KEY AUTOINCREMENT, chapter TEXT NOT NULL,
                section TEXT, subsection TEXT, type TEXT, title TEXT, frontend_link_id TEXT UNIQUE
            );
            CREATE TABLE IF NOT EXISTS knowledge_mistake_relation_table (
                id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                knowledge_id INTEGER NOT NULL REFERENCES knowledge_table(id),
                mistake_id INTEGER NOT NULL REFERENCES mistake_table(id),
                UNIQUE (knowledge_id, mistake_id)
            );
            CREATE TABLE IF NOT EXISTS mistake_details (
                id INTEGER PRIMARY KEY REFERENCES mistake_table(id) ON DELETE CASCADE,
                question TEXT NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('pending','reviewed'))
            );
            CREATE TABLE IF NOT EXISTS mistake_topics (
                mistake_id INTEGER NOT NULL REFERENCES mistake_table(id) ON DELETE CASCADE,
                topic_id TEXT NOT NULL, position INTEGER NOT NULL,
                PRIMARY KEY (mistake_id, topic_id)
            );
            CREATE TABLE IF NOT EXISTS mistake_tags (
                mistake_id INTEGER NOT NULL REFERENCES mistake_table(id) ON DELETE CASCADE,
                tag TEXT NOT NULL, PRIMARY KEY (mistake_id, tag)
            );
            CREATE TABLE IF NOT EXISTS mistake_creation_keys (
                request_key TEXT PRIMARY KEY, mistake_id TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS mistake_notes (
                mistake_id INTEGER NOT NULL REFERENCES mistake_table(id) ON DELETE CASCADE,
                id TEXT NOT NULL, body TEXT NOT NULL, field TEXT, start INTEGER, quote TEXT,
                PRIMARY KEY (mistake_id, id)
            );
        """)
        with db:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db


def read_entries(db, *, entry_id=None, topic_id=None, tag=None):
    query = """
        SELECT CAST(m.id AS TEXT) AS id, m.title, m.solution,
            COALESCE(m.reason, '') AS reason, COALESCE(d.question, m.title) AS question,
            COALESCE(d.status, 'pending') AS status, t.topic_id,
            (SELECT json_group_array(knowledge_id) FROM (
                SELECT knowledge_id FROM knowledge_mistake_relation_table
                WHERE mistake_id=m.id ORDER BY knowledge_id
            )) AS knowledge_json, (SELECT json_group_array(tag) FROM
            (SELECT tag FROM mistake_tags WHERE mistake_id=m.id ORDER BY rowid)
        ) AS tags_json FROM mistake_table m
        LEFT JOIN mistake_details d ON m.id=d.id
        LEFT JOIN mistake_topics t ON m.id=t.mistake_id
    """
    clauses, args = [], []
    if entry_id is not None:
        clauses.append("m.id=?")
        args.append(entry_id)
    if topic_id is not None:
        clauses.append("m.id IN (SELECT mistake_id FROM mistake_topics WHERE topic_id=?)")
        args.append(topic_id)
    if tag is not None:
        clauses.append("m.id IN (SELECT mistake_id FROM mistake_tags WHERE tag=?)")
        args.append(tag)
    if clauses:
        query += " WHERE " + " AND ".join(clauses)
    rows = db.execute(query + " ORDER BY m.rowid DESC, t.position", args)
    entries = {}
    for row in rows:
        key = row["id"]
        if key not in entries:
            entries[key] = {field: row[field] for field in row.keys()
                            if field not in ("topic_id", "tags_json", "knowledge_json")}
            entries[key]["tags"] = json.loads(row["tags_json"])
            entries[key]["knowledgeIds"] = json.loads(row["knowledge_json"])
            entries[key].update(topicIds=[], topicId=row["topic_id"])
        if row["topic_id"] is not None:
            entries[key]["topicIds"].append(row["topic_id"])
    return list(entries.values())


def set_topics(db, entry_id, topics):
    db.execute("DELETE FROM mistake_topics WHERE mistake_id=?", (entry_id,))
    db.executemany("INSERT INTO mistake_topics VALUES (?,?,?)",
                   [(entry_id, topic, index) for index, topic in enumerate(topics)])


def set_tags(db, entry_id, tags):
    db.execute("DELETE FROM mistake_tags WHERE mistake_id=?", (entry_id,))
    db.executemany("INSERT INTO mistake_tags VALUES (?,?)",
                   [(entry_id, tag) for tag in dict.fromkeys(tags)])
