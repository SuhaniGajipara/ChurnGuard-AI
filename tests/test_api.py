from fastapi.testclient import TestClient
from backend.app.main import app


client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "model_ready" in body
    assert "dataset_ready" in body


def test_model_info_endpoint():
    res = client.get("/model-info")
    assert res.status_code == 200
    assert "ready" in res.json()
