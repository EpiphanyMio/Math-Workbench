import math
import unittest

from fastapi.testclient import TestClient

from app.main import app


class PlotApiTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def sample(self, expression="sin(x)", **overrides):
        payload = {"expression": expression, "xMin": -1, "xMax": 1, "sampleCount": 5}
        return self.client.post("/api/v1/plot/sample", json=payload | overrides)

    def test_frontend_request_and_response(self):
        response = self.sample(" x^2 ", sampleCount=201)
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["expression"], "x^2")
        self.assertEqual(len(result["segments"]), 1)
        points = result["segments"][0]
        self.assertEqual(len(points), 201)
        self.assertEqual(points[0], {"x": -1, "y": 1})
        self.assertEqual(points[100], {"x": 0, "y": 0})
        self.assertEqual(points[-1], {"x": 1, "y": 1})

    def test_splits_at_invalid_sample_and_between_samples(self):
        for expression, count in (("1/x", 5), ("1/x", 2), ("tan(x)", 2)):
            with self.subTest(expression=expression, count=count):
                response = self.sample(expression, xMax=2 if expression == "tan(x)" else 1,
                                       sampleCount=count)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(len(response.json()["segments"]), 2)

    def test_domain_and_empty_result(self):
        response = self.sample("sqrt(x)")
        self.assertEqual(response.status_code, 200)
        points = response.json()["segments"][0]
        self.assertEqual([point["x"] for point in points], [0, 0.5, 1])
        self.assertEqual(self.sample("sqrt(-1)").json()["segments"], [])

    def test_large_finite_bounds(self):
        response = self.sample("x", xMin=-1e308, xMax=1e308)
        self.assertEqual(response.status_code, 200)
        points = response.json()["segments"][0]
        self.assertEqual(len(points), 5)
        self.assertTrue(all(math.isfinite(point["y"]) for point in points))

    def test_invalid_input(self):
        for response in (
            self.sample("x.real"), self.sample("unknown(x)"), self.sample(r"\frac{1}"),
            self.sample(" "), self.sample(xMin=1), self.sample(xMin="0"),
            self.sample(sampleCount=1), self.sample(sampleCount=2001),
            self.sample(sampleCount=2.5),
        ):
            self.assertEqual(response.status_code, 422)

    def test_latex_fraction_power_root_and_implicit_multiplication(self):
        response = self.sample(r"\frac{2x^{2}+\sqrt{4}}{2}", sampleCount=3)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["expression"], r"\frac{2x^{2}+\sqrt{4}}{2}")
        self.assertEqual([point["y"] for point in response.json()["segments"][0]], [2, 1, 2])

    def test_latex_trigonometry_and_discontinuity(self):
        response = self.sample(r"\sin\left(\frac{\pi}{2}x\right)", sampleCount=3)
        self.assertEqual(response.status_code, 200)
        self.assertEqual([point["y"] for point in response.json()["segments"][0]], [-1, 0, 1])
        response = self.sample(r"\frac{1}{x}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["segments"]), 2)

    def test_single_variable_shorthand_matches_explicit_arguments(self):
        for shorthand, explicit in (
            ("sinx", "sin(x)"), ("sin x", "sin(x)"), (r"\sinx", "sin(x)"),
            ("2sinx+cosx", "2sin(x)+cos(x)"), ("sinx^2", "sin(x^2)"),
            ("arctanx", "atan(x)"), ("log10x", "log10(x)"), ("sqrtx", "sqrt(x)"),
        ):
            with self.subTest(shorthand=shorthand):
                response = self.sample(shorthand, xMin=0.25)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()["expression"], shorthand)
                self.assertEqual(response.json()["segments"], self.sample(explicit, xMin=0.25).json()["segments"])

    def test_shorthand_keeps_argument_validation(self):
        for expression, detail in (
            ("sin", "函数缺少参数"), ("sin()", "括号内缺少表达式"),
            ("sin2x", "复合参数请使用括号"), ("sinx^", "次方缺少指数"),
            ("sinxy", "不支持"), ("sinx1", "不支持"),
        ):
            with self.subTest(expression=expression):
                response = self.sample(expression)
                self.assertEqual(response.status_code, 422, response.text)
                self.assertIn(detail, response.json()["detail"])

    def test_rejects_unknown_latex_commands_and_unbalanced_groups(self):
        for expression in (r"\unknown{x}", r"\frac{x}{2", r"\sin", r"\sqrt{}"):
            with self.subTest(expression=expression):
                self.assertEqual(self.sample(expression).status_code, 422)

    def test_non_finite_json_number_returns_displayable_error(self):
        response = self.client.post(
            "/api/v1/plot/sample",
            content='{"expression":"x","xMin":-1e999,"xMax":1,"sampleCount":2}',
            headers={"Content-Type": "application/json"},
        )
        self.assertEqual(response.status_code, 422)
        self.assertIsInstance(response.json()["detail"], str)
