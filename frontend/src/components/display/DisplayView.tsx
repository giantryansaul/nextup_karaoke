import { useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { SessionState } from '../../types';
import { useWebSocket } from '../../hooks/useWebSocket';
import { YouTubePlayer } from './YouTubePlayer';
import { QueueSidebar } from './QueueSidebar';

const APP_URL = import.meta.env.VITE_APP_URL ?? window.location.origin;
const API_BASE = import.meta.env.VITE_API_URL ?? '';

// Show "Next Up in N" for the last N seconds of a song.
const COUNTDOWN_SECONDS = 5;

export function DisplayView() {
  const { partyCode } = useParams<{ partyCode: string }>();
  const code = (partyCode ?? '').toUpperCase();
  const navigate = useNavigate();
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [skipToNearEndSignal, setSkipToNearEndSignal] = useState(0);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);

  const handlePartyEnd = useCallback(() => {
    navigate('/', { replace: true });
  }, [navigate]);

  useWebSocket(setSessionState, code, handlePartyEnd);

  const queue = sessionState?.queue ?? [];
  const nowPlayingId = sessionState?.now_playing ?? null;
  const isPaused = sessionState?.is_paused ?? false;
  const restartSignal = sessionState?.restart_signal ?? 0;
  const playbackRate = sessionState?.playback_rate ?? 1;
  const nowPlayingItem = queue.find((i) => i.id === nowPlayingId) ?? null;

  // Collapse the player's raw remaining time into the integer the sidebar shows,
  // so state only changes once per second during the final countdown.
  const handleRemainingTimeChange = useCallback((remaining: number | null) => {
    const next =
      remaining !== null && remaining > 0 && remaining <= COUNTDOWN_SECONDS
        ? Math.max(1, Math.ceil(remaining))
        : null;
    setCountdownSeconds((prev) => (prev === next ? prev : next));
  }, []);

  // Every advance names the item it is for, so the server can ignore a stale
  // request (the player can signal the end of one song more than once).
  const advance = useCallback(async (currentItemId: string | null) => {
    try {
      await fetch(`${API_BASE}/api/parties/${code}/queue/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_item_id: currentItemId }),
      });
    } catch { /* WebSocket delivers updated state regardless */ }
  }, [code]);

  const handleVideoEnded = useCallback(
    (endedItemId: string) => advance(endedItemId),
    [advance],
  );

  const handlePause = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/parties/${code}/queue/pause`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paused: !isPaused }),
      });
    } catch { /* ignore */ }
  }, [code, isPaused]);

  const handleSkip = useCallback(() => advance(nowPlayingId), [advance, nowPlayingId]);

  const handleRestart = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/parties/${code}/queue/restart`, { method: 'POST' });
    } catch { /* ignore */ }
  }, [code]);

  const handlePlaybackRateChange = useCallback(async (rate: number) => {
    try {
      await fetch(`${API_BASE}/api/parties/${code}/queue/speed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rate }),
      });
    } catch { /* ignore */ }
  }, [code]);

  const handleEndParty = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/parties/${code}`, { method: 'DELETE' });
    } catch { /* ignore */ }
    navigate('/', { replace: true });
  }, [code, navigate]);

  const joinUrl = `${APP_URL}/join/${code}`;

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      background: '#000',
      overflow: 'hidden',
    }}>
      {/* YouTube player — 80% */}
      <div style={{ flex: '0 0 80%', height: '100%' }}>
        <YouTubePlayer
          nowPlayingItemId={nowPlayingItem?.id ?? null}
          nowPlayingVideoId={nowPlayingItem?.video_id ?? null}
          isPaused={isPaused}
          restartSignal={restartSignal}
          skipToNearEndSignal={skipToNearEndSignal}
          playbackRate={playbackRate}
          onVideoEnded={handleVideoEnded}
          onRemainingTimeChange={handleRemainingTimeChange}
        />
      </div>

      {/* Queue sidebar — 20% */}
      <div style={{ flex: '0 0 20%', height: '100%', overflow: 'hidden' }}>
        <QueueSidebar
          queue={queue}
          nowPlayingId={nowPlayingId}
          isPaused={isPaused}
          playbackRate={playbackRate}
          countdownSeconds={countdownSeconds}
          partyCode={code}
          joinUrl={joinUrl}
          onPause={handlePause}
          onSkip={handleSkip}
          onRestart={handleRestart}
          onPlaybackRateChange={handlePlaybackRateChange}
          onSkipToNearEnd={() => setSkipToNearEndSignal((s) => s + 1)}
          onEndParty={handleEndParty}
        />
      </div>
    </div>
  );
}
