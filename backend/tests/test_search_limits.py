"""Search must stay within a small, fixed memory and connection budget.

Each search holds several MB while it parses a YouTube results page, so an
unbounded number of overlapping searches gets the service OOM-killed.
"""
import asyncio
import threading
import time

import httpx
import pytest
import youtube_search
from fastapi import HTTPException
from fastapi.testclient import TestClient

import main
from routes import search


@pytest.fixture
def http_clients(monkeypatch):
    """Answer oEmbed checks locally and record every HTTP client created."""
    created: list[httpx.AsyncClient] = []
    real_client = httpx.AsyncClient

    def make_client(*args, **kwargs):
        transport = httpx.MockTransport(lambda request: httpx.Response(200, json={}))
        client = real_client(*args, transport=transport, **kwargs)
        created.append(client)
        return client

    monkeypatch.setattr(search.httpx, "AsyncClient", make_client)
    monkeypatch.setattr(search, "_http_client", None, raising=False)
    return created


class FakeYoutube:
    """Stands in for the YouTube scrape and tracks how many run at once."""

    def __init__(self) -> None:
        self.running = 0
        self.peak = 0
        self._lock = threading.Lock()

    def __call__(self, terms: str, **kwargs) -> "FakeYoutube":
        with self._lock:
            self.running += 1
            self.peak = max(self.peak, self.running)
        time.sleep(0.05)
        with self._lock:
            self.running -= 1
        return self

    def to_dict(self) -> list[dict]:
        return [{"id": "abc", "title": "Song", "channel": "c", "thumbnails": ["t"], "duration": "3:00"}]


def test_overlapping_searches_run_at_most_two_at_a_time(monkeypatch, http_clients):
    youtube = FakeYoutube()
    monkeypatch.setattr(search, "YoutubeSearch", youtube)

    async def burst():
        return await asyncio.gather(*[search.search_youtube(q=f"song {i}") for i in range(8)])

    responses = asyncio.run(burst())

    assert youtube.peak == 2
    assert [r["results"][0]["video_id"] for r in responses] == ["abc"] * 8


def test_searches_share_one_http_client(monkeypatch, http_clients):
    monkeypatch.setattr(search, "YoutubeSearch", FakeYoutube())

    async def two_searches():
        await search.search_youtube(q="one")
        await search.search_youtube(q="two")

    asyncio.run(two_searches())

    assert len(http_clients) == 1


def test_http_client_is_closed_on_shutdown(monkeypatch, http_clients):
    monkeypatch.delenv("REDIS_URL", raising=False)
    monkeypatch.setattr(search, "YoutubeSearch", FakeYoutube())

    with TestClient(main.app) as client:
        assert client.get("/api/search", params={"q": "one"}).status_code == 200
        assert not http_clients[-1].is_closed

    assert all(c.is_closed for c in http_clients)
    assert search._http_client is None


def test_unusable_youtube_response_gives_up_within_ten_seconds(monkeypatch, http_clients):
    timeouts: list[float] = []

    class EmptyPage:
        text = "<html></html>"

    def fake_get(url, timeout, **kwargs):
        timeouts.append(timeout)
        return EmptyPage()

    monkeypatch.setattr(youtube_search.requests, "get", fake_get)

    with pytest.raises(HTTPException) as exc:
        asyncio.run(search.search_youtube(q="one"))

    assert exc.value.status_code == 502
    assert sum(timeouts) <= 10
