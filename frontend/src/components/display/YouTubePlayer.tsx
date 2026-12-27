/// <reference types="youtube" />
import { useEffect, useRef, useState } from 'react';

// How often to report remaining time so the sidebar countdown ticks smoothly.
const REMAINING_POLL_MS = 500;

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
  }
}

// Module-level promise resolves when the IFrame API is ready
let ytReadyResolve!: () => void;
const ytReady = new Promise<void>((resolve) => {
  ytReadyResolve = resolve;
});

let ytRequested = false;

// Called when a player mounts, not on import: YouTube must not be contacted
// before people agree to the privacy policy.
function loadYouTubeApi() {
  if (ytRequested) return;
  ytRequested = true;
  if (window.YT && window.YT.Player) {
    ytReadyResolve();
    return;
  }
  window.onYouTubeIframeAPIReady = () => ytReadyResolve();
  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(script);
}

interface YouTubePlayerProps {
  /** Queue item id of the current song; a new id always (re)loads the player. */
  nowPlayingItemId: string | null;
  nowPlayingVideoId: string | null;
  isPaused: boolean;
  restartSignal: number;
  skipToNearEndSignal: number;
  playbackRate: number;
  /** Called with the queue item id the player was playing when it ended. */
  onVideoEnded: (itemId: string) => void;
  onRemainingTimeChange: (remaining: number | null) => void;
}

export function YouTubePlayer({
  nowPlayingItemId,
  nowPlayingVideoId,
  isPaused,
  restartSignal,
  skipToNearEndSignal,
  playbackRate,
  onVideoEnded,
  onRemainingTimeChange,
}: YouTubePlayerProps) {
  const playerRef = useRef<YT.Player | null>(null);
  const onEndedRef = useRef(onVideoEnded);
  const onRemainingRef = useRef(onRemainingTimeChange);
  const prevIsPausedRef = useRef(false);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Which queue item is loaded in the player. End-of-song signals report this id
  // so the server can drop stale ones (e.g. an ENDED induced by stopVideo()).
  const loadedItemIdRef = useRef<string | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [started, setStarted] = useState(false);
  const [embedError, setEmbedError] = useState(false);

  // Always keep the refs current without recreating the player
  onEndedRef.current = onVideoEnded;
  onRemainingRef.current = onRemainingTimeChange;

  // Create the player once after the API is ready
  useEffect(() => {
    let mounted = true;
    loadYouTubeApi();
    void ytReady.then(() => {
      if (!mounted) return;
      playerRef.current = new YT.Player('yt-player', {
        height: '100%',
        width: '100%',
        videoId: '',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
        } as YT.PlayerVars,
        events: {
          onStateChange: (event: YT.OnStateChangeEvent) => {
            if (event.data === YT.PlayerState.PLAYING) {
              if (remainingIntervalRef.current) clearInterval(remainingIntervalRef.current);
              remainingIntervalRef.current = setInterval(() => {
                const player = playerRef.current;
                if (!player) return;
                const duration = player.getDuration();
                const current = player.getCurrentTime();
                onRemainingRef.current(duration > 0 ? duration - current : null);
              }, REMAINING_POLL_MS);
            } else {
              if (remainingIntervalRef.current) clearInterval(remainingIntervalRef.current);
              remainingIntervalRef.current = null;
              onRemainingRef.current(null);
            }
            if (event.data === YT.PlayerState.ENDED) {
              const endedItemId = loadedItemIdRef.current;
              if (endedItemId) onEndedRef.current(endedItemId);
            }
          },
          onError: (event: YT.OnErrorEvent) => {
            // 101 / 150: embedding disabled by video owner
            if (event.data === 101 || event.data === 150) {
              setEmbedError(true);
              errorTimerRef.current = setTimeout(() => {
                setEmbedError(false);
                const erroredItemId = loadedItemIdRef.current;
                if (erroredItemId) onEndedRef.current(erroredItemId);
              }, 4000);
            }
          },
        },
      });
    });
    return () => {
      mounted = false;
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      if (remainingIntervalRef.current) clearInterval(remainingIntervalRef.current);
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  // Load the video when the queue item changes (keyed on item id so the same
  // video queued twice in a row still reloads); stop player when queue empties.
  useEffect(() => {
    if (!playerRef.current || !started) return;
    if (!nowPlayingItemId || !nowPlayingVideoId) {
      // Clear first: stopVideo() may emit ENDED, which must not count as a song ending.
      loadedItemIdRef.current = null;
      playerRef.current.stopVideo();
      return;
    }
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    if (remainingIntervalRef.current) {
      clearInterval(remainingIntervalRef.current);
      remainingIntervalRef.current = null;
    }
    onRemainingRef.current(null);
    setEmbedError(false);
    loadedItemIdRef.current = nowPlayingItemId;
    playerRef.current.loadVideoById(nowPlayingVideoId);
  }, [nowPlayingItemId, nowPlayingVideoId, started]);

  // Pause or resume in response to synced is_paused state
  useEffect(() => {
    if (!playerRef.current || !started) return;
    if (isPaused === prevIsPausedRef.current) return;
    prevIsPausedRef.current = isPaused;
    if (isPaused) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [isPaused, started]);

  // Apply synced playback rate. Rate feedback is rendered in the sidebar, not
  // over the player — YouTube's Required Minimum Functionality forbids overlays
  // in front of any part of the embedded player.
  useEffect(() => {
    if (!playerRef.current || !started) return;
    try {
      playerRef.current.setPlaybackRate(playbackRate);
    } catch {
      /* player may not be ready yet */
    }
  }, [playbackRate, started]);

  // Re-apply rate after a new video loads (YouTube resets to 1× on loadVideoById)
  useEffect(() => {
    if (!playerRef.current || !started || !nowPlayingItemId) return;
    const player = playerRef.current;
    const apply = () => {
      try {
        player.setPlaybackRate(playbackRate);
      } catch {
        /* ignore */
      }
    };
    // loadVideoById is async; nudge rate shortly after load
    const t = setTimeout(apply, 400);
    return () => clearTimeout(t);
  }, [nowPlayingItemId, playbackRate, started]);

  // Seek to start when restart is requested; isPaused is intentionally read
  // at call time only — adding it to deps would cause spurious re-seeks on pause toggle
  useEffect(() => {
    if (!playerRef.current || !started || restartSignal === 0) return;
    playerRef.current.seekTo(0, true);
    if (!isPaused) playerRef.current.playVideo();
  }, [restartSignal, started]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playerRef.current || !started || skipToNearEndSignal === 0) return;
    const duration = playerRef.current.getDuration();
    if (duration > 0) playerRef.current.seekTo(Math.max(0, duration - 10), true);
  }, [skipToNearEndSignal, started]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStart = () => {
    setShowOverlay(false);
    setStarted(true);
    if (nowPlayingItemId && nowPlayingVideoId && playerRef.current) {
      loadedItemIdRef.current = nowPlayingItemId;
      playerRef.current.loadVideoById(nowPlayingVideoId);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000' }}>
      <div id="yt-player" style={{ width: '100%', height: '100%' }} />

      {!nowPlayingVideoId && !showOverlay && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: '#000',
        }}>
          <p style={{ fontSize: '64px', margin: '0 0 16px' }}>🎤</p>
          <p style={{ color: '#fff', fontSize: '24px', fontWeight: 700 }}>Waiting for songs...</p>
          <p style={{ color: '#666', fontSize: '16px' }}>Add songs from your phone to get started</p>
        </div>
      )}

      {embedError && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.88)',
          zIndex: 5,
        }}>
          <p style={{ fontSize: '56px', margin: '0 0 16px' }}>🚫</p>
          <p style={{ color: '#fff', fontSize: '22px', fontWeight: 700, margin: '0 0 8px' }}>
            This video can't be played here
          </p>
          <p style={{ color: '#888', fontSize: '15px', margin: 0 }}>
            Skipping to next song...
          </p>
        </div>
      )}

      {showOverlay && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.92)',
          zIndex: 10,
        }}>
          <h1 style={{ fontSize: '48px', fontWeight: 900, margin: '0 0 8px', letterSpacing: '-0.02em' }}>
            NextUp Karaoke
          </h1>
          <p style={{ color: '#ddd', fontSize: '18px', margin: '0 0 40px' }}>
            Party Display
          </p>
          <button
            onClick={handleStart}
            style={{
              padding: '18px 48px',
              background: '#fff',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              fontSize: '20px',
              fontWeight: 800,
              cursor: 'pointer',
              letterSpacing: '-0.01em',
            }}
          >
            Start Party 🎉
          </button>
          <p style={{ color: '#ddd', fontSize: '13px', marginTop: '16px' }}>
            Click once to enable autoplay
          </p>
        </div>
      )}

    </div>
  );
}
