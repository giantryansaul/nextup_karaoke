import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { LegalLinks } from '../shared/LegalLinks';
import type { QueueItem } from '../../types';
import { canStepPlaybackRate, formatPlaybackRate, stepPlaybackRate } from '../../playbackRates';

interface QueueSidebarProps {
  queue: QueueItem[];
  nowPlayingId: string | null;
  isPaused: boolean;
  playbackRate: number;
  /** Seconds left in the current song during the final countdown, else null. */
  countdownSeconds: number | null;
  partyCode: string;
  joinUrl: string;
  onPause: () => void;
  onSkip: () => void;
  onRestart: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onSkipToNearEnd: () => void;
  onEndParty: () => void;
}

function getVisibleItems(upcoming: QueueItem[]): { items: QueueItem[]; hasEllipsis: boolean } {
  if (upcoming.length <= 6) return { items: upcoming, hasEllipsis: false };
  return {
    items: [...upcoming.slice(0, 3), ...upcoming.slice(-3)],
    hasEllipsis: true,
  };
}

export function QueueSidebar({
  queue,
  nowPlayingId,
  isPaused,
  playbackRate,
  countdownSeconds,
  partyCode,
  joinUrl,
  onPause,
  onSkip,
  onRestart,
  onPlaybackRateChange,
  onSkipToNearEnd,
  onEndParty,
}: QueueSidebarProps) {
  const [showEndPartyModal, setShowEndPartyModal] = useState(false);
  const [rateFlash, setRateFlash] = useState<'faster' | 'slower' | null>(null);
  const prevPlaybackRateRef = useRef<number | null>(null);
  const nowPlaying = queue.find((i) => i.id === nowPlayingId) ?? null;
  const upcoming = queue.filter((i) => i.id !== nowPlayingId);
  const { items, hasEllipsis } = getVisibleItems(upcoming);
  const hasNowPlaying = nowPlayingId !== null;
  const canSlow = hasNowPlaying && canStepPlaybackRate(playbackRate, -1);
  const canFast = hasNowPlaying && canStepPlaybackRate(playbackRate, 1);
  const rateHighlight = playbackRate !== 1;

  // Rate-change feedback lives here rather than over the player, which YouTube's
  // Required Minimum Functionality does not allow.
  useEffect(() => {
    const prev = prevPlaybackRateRef.current;
    prevPlaybackRateRef.current = playbackRate;
    if (prev === null || prev === playbackRate) return;
    setRateFlash(playbackRate > prev ? 'faster' : 'slower');
    const timer = setTimeout(() => setRateFlash(null), 1800);
    return () => clearTimeout(timer);
  }, [playbackRate]);

  const handleEndPartyConfirm = () => {
    setShowEndPartyModal(false);
    onEndParty();
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      background: '#0a0a0a',
      borderLeft: '1px solid #1a1a1a',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '12px 12px 10px', borderBottom: '1px solid #1a1a1a', flexShrink: 0 }}>
        <h2 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Queue
        </h2>
        {/* Remote controls */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={onPause}
            disabled={!hasNowPlaying}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: !hasNowPlaying ? '#111' : isPaused ? '#1a2a1a' : '#1a1a2a',
              color: !hasNowPlaying ? '#333' : isPaused ? '#4ade80' : '#88aaff',
              border: `1px solid ${!hasNowPlaying ? '#1a1a1a' : isPaused ? '#2a5a2a' : '#2a2a5a'}`,
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: !hasNowPlaying ? 'not-allowed' : 'pointer',
            }}
          >
            {isPaused ? '▶ Continue' : '⏸ Pause'}
          </button>
          <button
            onClick={onRestart}
            disabled={!hasNowPlaying}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: !hasNowPlaying ? '#111' : '#1a1a0a',
              color: !hasNowPlaying ? '#333' : '#facc15',
              border: `1px solid ${!hasNowPlaying ? '#1a1a1a' : '#3a3a0a'}`,
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: !hasNowPlaying ? 'not-allowed' : 'pointer',
            }}
          >
            ⏮ Restart
          </button>
          <button
            onClick={onSkip}
            disabled={!hasNowPlaying}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: !hasNowPlaying ? '#111' : '#1a1a1a',
              color: !hasNowPlaying ? '#333' : '#ccc',
              border: `1px solid ${!hasNowPlaying ? '#1a1a1a' : '#2a2a2a'}`,
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: !hasNowPlaying ? 'not-allowed' : 'pointer',
            }}
          >
            ⏭ Skip
          </button>
        </div>
        <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
          <button
            onClick={() => onPlaybackRateChange(stepPlaybackRate(playbackRate, -1))}
            disabled={!canSlow}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: !canSlow ? '#111' : '#1a1218',
              color: !canSlow ? '#333' : '#f9a8d4',
              border: `1px solid ${!canSlow ? '#1a1a1a' : '#3a2a35'}`,
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 700,
              cursor: !canSlow ? 'not-allowed' : 'pointer',
            }}
          >
            −
          </button>
          <div
            style={{
              flex: 1.4,
              padding: '8px 4px',
              background: !hasNowPlaying ? '#111' : rateHighlight ? '#1a1520' : '#141414',
              color: !hasNowPlaying ? '#333' : rateHighlight ? '#f0abfc' : '#aaa',
              border: `1px solid ${!hasNowPlaying ? '#1a1a1a' : rateHighlight ? '#4a2a55' : '#2a2a2a'}`,
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 800,
              textAlign: 'center',
              letterSpacing: '0.02em',
              animation: rateFlash ? 'rateFlashIn 0.2s ease-out' : undefined,
            }}
          >
            {rateFlash === 'faster' ? '▲ ' : rateFlash === 'slower' ? '▼ ' : ''}
            {formatPlaybackRate(playbackRate)}
          </div>
          <button
            onClick={() => onPlaybackRateChange(stepPlaybackRate(playbackRate, 1))}
            disabled={!canFast}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: !canFast ? '#111' : '#1a1218',
              color: !canFast ? '#333' : '#f9a8d4',
              border: `1px solid ${!canFast ? '#1a1a1a' : '#3a2a35'}`,
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 700,
              cursor: !canFast ? 'not-allowed' : 'pointer',
            }}
          >
            +
          </button>
        </div>
        {import.meta.env.DEV && (
          <button
            onClick={onSkipToNearEnd}
            disabled={!hasNowPlaying}
            style={{
              marginTop: '6px',
              width: '100%',
              padding: '5px 4px',
              background: 'transparent',
              color: !hasNowPlaying ? '#333' : '#444',
              border: '1px dashed #2a2a2a',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              cursor: !hasNowPlaying ? 'not-allowed' : 'pointer',
              letterSpacing: '0.03em',
            }}
          >
            ⏩ Skip to −10s (dev)
          </button>
        )}
      </div>

      {/* Now Playing */}
      {nowPlaying && (
        <div style={{ padding: '12px', borderBottom: '1px solid #1a1a1a', flexShrink: 0, background: '#0d1a0d' }}>
          <p style={{ margin: '0 0 6px', fontSize: '9px', fontWeight: 700, color: '#4ade80', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Now Playing
          </p>
          <QueueEntry item={nowPlaying} />
        </div>
      )}

      {/* Up Next */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {upcoming.length > 0 && countdownSeconds !== null && (
          <div style={{
            margin: '10px 12px 0',
            padding: '8px 10px',
            background: '#1a1520',
            border: '1px solid #4a2a55',
            borderRadius: '8px',
            color: '#f0abfc',
            fontSize: '13px',
            fontWeight: 800,
            textAlign: 'center',
            letterSpacing: '0.02em',
            animation: 'rateFlashIn 0.2s ease-out',
          }}>
            Next Up in {countdownSeconds}
          </div>
        )}
        {upcoming.length > 0 && (
          <p style={{ margin: '10px 12px 6px', fontSize: '9px', fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Up Next
          </p>
        )}
        {items.slice(0, hasEllipsis ? 3 : items.length).map((item) => (
          <div key={item.id} style={{ padding: '8px 12px', borderBottom: '1px solid #111' }}>
            <QueueEntry item={item} />
          </div>
        ))}
        {hasEllipsis && (
          <div style={{ padding: '8px 12px', textAlign: 'center' }}>
            <span style={{ color: '#444', fontSize: '18px', letterSpacing: '4px' }}>···</span>
            <p style={{ margin: '2px 0 0', fontSize: '10px', color: '#444' }}>{upcoming.length - 6} more</p>
          </div>
        )}
        {hasEllipsis && items.slice(3).map((item) => (
          <div key={item.id} style={{ padding: '8px 12px', borderBottom: '1px solid #111' }}>
            <QueueEntry item={item} />
          </div>
        ))}
        {upcoming.length === 0 && !nowPlaying && (
          <p style={{ textAlign: 'center', color: '#333', padding: '24px 12px', fontSize: '13px' }}>
            Queue is empty
          </p>
        )}
      </div>

      {/* QR Code + Join Info — anchored to bottom, always centered */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid #1a1a1a',
        flexShrink: 0,
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px',
      }}>
        <p style={{ margin: 0, fontSize: '10px', color: '#666', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Scan to join
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
          <QRCodeSVG
            value={joinUrl}
            size={110}
            bgColor="#000000"
            fgColor="#ffffff"
            level="M"
          />
        </div>
        <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#fff', wordBreak: 'break-all', textAlign: 'center', lineHeight: 1.3 }}>
          {joinUrl}
        </p>
        <p style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff', letterSpacing: '0.3em', textTransform: 'uppercase' }}>
          {partyCode}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: '11px', fontWeight: 700, color: '#fff', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          NextUp Karaoke
        </p>
      </div>

      {/* End Party button */}
      <div style={{ padding: '8px 12px 12px', flexShrink: 0 }}>
        <button
          onClick={() => setShowEndPartyModal(true)}
          style={{
            width: '100%',
            padding: '8px',
            background: '#1a0505',
            color: '#ff6b6b',
            border: '1px solid #4a1010',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 700,
            cursor: 'pointer',
            letterSpacing: '0.04em',
          }}
        >
          ✕ End Party
        </button>
        <div style={{ marginTop: '8px', textAlign: 'center' }}>
          <LegalLinks />
        </div>
      </div>

      {/* End Party Confirmation Modal */}
      {showEndPartyModal && (
        <div
          onClick={() => setShowEndPartyModal(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 200,
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#111',
              border: '1px solid #333',
              borderRadius: '16px',
              padding: '28px 24px',
              width: '100%',
              maxWidth: '380px',
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '28px', margin: '0 0 16px' }}>⚠️</p>
            <p style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 800, lineHeight: 1.3 }}>
              END THE PARTY?
            </p>
            <p style={{ margin: '0 0 28px', fontSize: '13px', color: '#666' }}>
              This will disconnect all users and remove all songs. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowEndPartyModal(false)}
                style={{
                  flex: 1, padding: '12px',
                  background: '#1a1a1a', color: '#fff',
                  border: '1px solid #333', borderRadius: '8px',
                  fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEndPartyConfirm}
                style={{
                  flex: 1, padding: '12px',
                  background: '#3a0a0a', color: '#ff6b6b',
                  border: '1px solid #6a1a1a', borderRadius: '8px',
                  fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                }}
              >
                End Party
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes rateFlashIn {
          from { opacity: 0; transform: scale(0.92); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

function QueueEntry({ item }: { item: QueueItem }) {
  return (
    <div>
      <p style={{
        margin: '0 0 2px',
        fontSize: '14px',
        fontWeight: 600,
        color: '#e0e0e0',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {item.title}
      </p>
      <p style={{
        margin: '0 0 2px',
        fontSize: '10px',
        color: '#666',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {item.channel}
      </p>
      <p style={{
        margin: 0,
        fontSize: '12px',
        color: item.added_by_color,
        fontWeight: 600,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {item.added_by_name}
      </p>
    </div>
  );
}
