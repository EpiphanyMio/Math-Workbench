import base64
import unittest
from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app


class RenderApiTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_sample_segments_produce_valid_png(self):
        sample = self.client.post(
            "/api/v1/plot/sample",
            json={"expression": "1/x", "xMin": -1, "xMax": 1, "sampleCount": 5},
        )
        self.assertEqual(sample.status_code, 200)
        segments = sample.json()["segments"]
        self.assertEqual(len(segments), 2)

        response = self.client.post("/api/v1/plot/render", json={"segments": segments})
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["mimeType"], "image/png")
        with Image.open(BytesIO(base64.b64decode(result["base64"], validate=True))) as image:
            self.assertEqual(image.format, "PNG")
            self.assertEqual(image.size, (960, 540))
            image.verify()

    def test_empty_plot_and_single_point(self):
        for segments in ([], [[{"x": 1, "y": 2}]]):
            with self.subTest(segments=segments):
                response = self.client.post("/api/v1/plot/render", json={"segments": segments})
                self.assertEqual(response.status_code, 200)

    def test_rejects_invalid_coordinates_and_total_size(self):
        point = {"x": 0, "y": 1}
        for segments in (
            [[]],
            [[{"x": "1", "y": 3}]],
            [[{"x": 1e101, "y": 0}]],
            [[point] * 2000, [point]],
        ):
            with self.subTest(length=len(segments)):
                response = self.client.post("/api/v1/plot/render", json={"segments": segments})
                self.assertEqual(response.status_code, 422)
