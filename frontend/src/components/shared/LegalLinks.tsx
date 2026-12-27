import type { CSSProperties } from 'react';

// Opened in a new tab so nobody loses a half-filled form or a running party.
const newTab = { target: '_blank', rel: 'noopener noreferrer' } as const;

export function AgreementLine({ action }: { action: string }) {
  const link: CSSProperties = { color: '#ddd', textDecoration: 'underline' };
  return (
    <p style={{ margin: 0, textAlign: 'center', color: '#999', fontSize: '13px', lineHeight: 1.6 }}>
      By {action}, you agree to the{' '}
      <a href="/privacy" {...newTab} style={link}>Privacy Policy</a> and{' '}
      <a href="/terms" {...newTab} style={link}>Terms</a>.
    </p>
  );
}

export function LegalLinks() {
  const link: CSSProperties = { color: '#999', textDecoration: 'underline', textUnderlineOffset: '3px' };
  return (
    <span style={{ display: 'inline-flex', gap: '14px', fontSize: '12px' }}>
      <a href="/privacy" {...newTab} style={link}>Privacy</a>
      <a href="/terms" {...newTab} style={link}>Terms</a>
    </span>
  );
}
