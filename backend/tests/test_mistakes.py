import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app


class MistakeApiTest(unittest.TestCase):
    path = "/api/v1/mistakes"

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        env = patch.dict(os.environ, MISTAKES_DB_PATH=str(Path(temp.name) / "test.sqlite3"))
        env.start()
        self.addCleanup(env.stop)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def create(self, **extra):
        return self.client.post(self.path, json={"question": "求导", "solution": "用链式法则"} | extra)

    def test_multitopic_round_trip(self):
        topics = ["chain-rule", "rolle-theorem"]
        catalog = self.client.get(self.path + "/topics").json()
        self.assertTrue(set(topics) <= {topic["id"] for topic in catalog})
        response = self.create(topicIds=topics + topics)
        self.assertEqual(response.status_code, 201)
        item = response.json()
        self.assertEqual(item["topicIds"], topics)
        self.assertEqual(item["title"], "求导")
        self.assertEqual(item["status"], "pending")
        url = self.path + "/" + item["id"]
        for topic in topics:
            self.assertEqual(self.client.get(self.path, params={"topicId": topic}).json(), [item])
        for status in ("reviewed", "pending"):
            updated = self.client.patch(url, json={"status": status}).json()
            self.assertEqual(updated["status"], status)
            self.assertEqual(updated["topicIds"], topics)
        self.assertEqual(self.client.patch(url, json={"topicIds": []}).json()["topicIds"], [])
        removed = self.client.delete(url)
        self.assertEqual((removed.status_code, removed.content), (204, b""))
        self.assertEqual(self.client.get(self.path).json(), [])
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.patch(url, json={"status": "pending"}).status_code, 404)

    def test_rejected_changes_preserve_entry(self):
        item = self.create(topicId="chain-rule").json()
        self.assertEqual(item["topicIds"], ["chain-rule"])
        for changes in ({"topicIds": ["unknown"], "title": "改变"},
                        {"topicIds": None}, {"solution": " "}, {"status": None}):
            with self.subTest(changes=changes):
                response = self.client.patch(self.path + "/" + item["id"], json=changes)
                self.assertEqual(response.status_code, 422)
                self.assertEqual(self.client.get(self.path).json(), [item])

    def test_only_question_and_solution_required(self):
        item = self.create().json()
        self.assertEqual(item["topicIds"], [])
        self.assertIsNone(item["topicId"])
        self.assertEqual(item["reason"], "")
        for body in ({"question": "题目"}, {"question": " ", "solution": "解法"},
                     {"solution": "解法"}, {"question": "题目", "solution": "\n"}):
            self.assertEqual(self.client.post(self.path, json=body).status_code, 422)
