import requests

res = requests.post(
    "http://127.0.0.1:8000/api/v1/plot/sample",
    json = {
        "expression": "\\frac{3x^2 - \\sin(2x) + e^{-x}}{\\sqrt{x^4 + 1}}",
        "xMin": -2,
        "xMax": 2,
        "sampleCount": 30
    }
)

res = requests.post(
    "http://127.0.0.1:8000/api/v1/plot/render",
    json = {
        "segments": res.json()['segments']
    }
)

data = res.json()

print(data)

print(f"data:{data['mimeType']};base64,{data['base64']}")