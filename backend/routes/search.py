from __future__ import annotations

import asyncio
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Optional

import httpx
from fastapi import APIRouter, HTTPException, Query
from youtube_search import YoutubeSearch

import session as store

router = APIRouter(tags=["search"])

CACHE_TTL = 86400  # 24 hours

# Each search holds several MB while it parses a YouTube results page, and glibc
# keeps freed memory per thread. Running these on asyncio's default pool (up to
# 32 threads) got the service OOM-killed, so searches queue for a small pool.
MAX_CONCURRENT_SEARCHES = 2
_search_pool = ThreadPoolExecutor(
    max_workers=MAX_CONCURRENT_SEARCHES, thread_name_prefix="yt-search"
)

# A stalled search occupies a pool slot, so give up quickly: 2 attempts, 5s each.
YOUTUBE_TIMEOUT = 5
YOUTUBE_RETRIES = 1

_http_client: Optional[httpx.AsyncClient] = None

BLACKLISTED_CHANNELS: set[str] = {
    "Backtrack Professional Karaoke Band - Topic",
    "Backtrack Professional Karaoke Band",
}


def _get_http_client() -> httpx.AsyncClient:
    """Return the shared client; building one per search is slow and memory-hungry."""
    global _http_client
    if _http_client is None:
        _http_client = httpx.AsyncClient()
    return _http_client


async def close_http_client() -> None:
    global _http_client
    if _http_client is not None:
        await _http_client.aclose()
        _http_client = None


def _do_search(query: str) -> list[dict[str, Any]]:
    results = YoutubeSearch(
        f"{query} karaoke",
        max_results=10,
        retries=YOUTUBE_RETRIES,
        timeout=YOUTUBE_TIMEOUT,
    ).to_dict()
    items: list[dict[str, Any]] = []
    for r in results:
        channel = r.get("channel", "")
        if channel in BLACKLISTED_CHANNELS:
            continue
        thumbnails = r.get("thumbnails", [])
        items.append(
            {
                "video_id": r.get("id", ""),
                "title": r.get("title", ""),
                "channel": channel,
                "thumbnail": thumbnails[0] if thumbnails else "",
                "duration": r.get("duration", ""),
            }
        )
    return items


async def _is_embeddable(client: httpx.AsyncClient, video_id: str) -> bool:
    try:
        url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        r = await client.get(url, timeout=5.0)
        return r.status_code == 200
    except Exception:
        return True  # assume embeddable on network error


@router.get("/search")
async def search_youtube(q: str = Query(..., min_length=1)) -> dict[str, Any]:
    cache_key = f"search:{hashlib.md5(q.lower().strip().encode()).hexdigest()}"

    cached = await store.cache_get(cache_key)
    if cached:
        return {"results": json.loads(cached)}

    try:
        loop = asyncio.get_event_loop()
        items = await loop.run_in_executor(_search_pool, _do_search, q)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"YouTube search failed: {exc}") from exc

    client = _get_http_client()
    checks = await asyncio.gather(*[_is_embeddable(client, vid["video_id"]) for vid in items])

    results = [item for item, ok in zip(items, checks) if ok]

    await store.cache_set(cache_key, json.dumps(results), ttl=CACHE_TTL)

    return {"results": results}
