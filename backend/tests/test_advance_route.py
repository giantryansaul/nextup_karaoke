"""The advance endpoint accepts an optional JSON body naming the current item."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

import session as store
from models import QueueItem
from routes import queue


def _client() -> TestClient:
    app = FastAPI()
    app.include_router(queue.router, prefix="/api")
    return TestClient(app)


def _item(video_id: str) -> QueueItem:
    return QueueItem(
        video_id=video_id, title=video_id, channel="c", thumbnail="t",
        added_by_id="u", added_by_name="u", added_by_color="#fff",
    )


def _seed(client: TestClient, code: str, *video_ids: str) -> list[QueueItem]:
    store.evict_from_cache(code)
    items = [_item(v) for v in video_ids]
    with client:
        import asyncio
        asyncio.run(store.create_party(code))
        for item in items:
            asyncio.run(store.add_queue_item(code, item))
    return items


def test_advance_with_no_body_still_works():
    client = _client()
    a, b = _seed(client, "ROUTE1", "A", "B")
    res = client.post("/api/parties/ROUTE1/queue/advance")
    assert res.status_code == 200
    assert res.json()["now_playing"] == b.id


def test_advance_with_stale_item_is_ignored():
    client = _client()
    a, b = _seed(client, "ROUTE2", "A", "B")
    res = client.post("/api/parties/ROUTE2/queue/advance", json={"current_item_id": a.id})
    assert res.json()["now_playing"] == b.id
    res = client.post("/api/parties/ROUTE2/queue/advance", json={"current_item_id": a.id})
    assert res.status_code == 200
    assert res.json()["now_playing"] == b.id
    assert [i["id"] for i in res.json()["queue"]] == [b.id]


def test_advance_with_null_item_is_unconditional():
    client = _client()
    a, b = _seed(client, "ROUTE3", "A", "B")
    res = client.post("/api/parties/ROUTE3/queue/advance", json={"current_item_id": None})
    assert res.json()["now_playing"] == b.id
