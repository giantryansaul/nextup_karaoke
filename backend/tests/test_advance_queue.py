"""Queue advance must be idempotent per song.

The display player can emit more than one end-of-song signal for the same
video (a natural ENDED after an already-requested advance, an ENDED induced by
stopVideo(), an embed-error timer). Each signal names the queue item the
player was actually playing; an advance for an item that is no longer playing
must be ignored, otherwise the next song is consumed without ever playing.
"""
import asyncio

import session as store
from models import QueueItem


def _item(video_id: str) -> QueueItem:
    return QueueItem(
        video_id=video_id,
        title=video_id,
        channel="c",
        thumbnail="t",
        added_by_id="u",
        added_by_name="u",
        added_by_color="#fff",
    )


async def _party_with(*video_ids: str) -> tuple[str, list[QueueItem]]:
    code = "TEST"
    store.evict_from_cache(code)
    await store.create_party(code)
    items = [_item(v) for v in video_ids]
    for item in items:
        await store.add_queue_item(code, item)
    return code, items


def test_advance_for_current_item_moves_to_next():
    async def run():
        code, (a, b) = await _party_with("A", "B")
        state = await store.advance_queue(code, current_item_id=a.id)
        assert state.now_playing == b.id
        assert [i.id for i in state.queue] == [b.id]

    asyncio.run(run())


def test_duplicate_advance_for_finished_item_is_ignored():
    """Two end signals for song A must not skip song B."""
    async def run():
        code, (a, b) = await _party_with("A", "B")
        await store.advance_queue(code, current_item_id=a.id)
        state = await store.advance_queue(code, current_item_id=a.id)
        assert state.now_playing == b.id
        assert [i.id for i in state.queue] == [b.id]

    asyncio.run(run())


def test_advance_after_queue_emptied_is_ignored():
    async def run():
        code, (a,) = await _party_with("A")
        await store.advance_queue(code, current_item_id=a.id)
        # A stale signal for A arrives after someone queued B.
        b = _item("B")
        await store.add_queue_item(code, b)
        state = await store.advance_queue(code, current_item_id=a.id)
        assert state.now_playing == b.id
        assert [i.id for i in state.queue] == [b.id]

    asyncio.run(run())


def test_advance_without_item_id_is_unconditional():
    """Older clients (mobile skip) send no body and keep working."""
    async def run():
        code, (a, b) = await _party_with("A", "B")
        state = await store.advance_queue(code)
        assert state.now_playing == b.id
        state = await store.advance_queue(code)
        assert state.now_playing is None
        assert state.queue == []

    asyncio.run(run())
