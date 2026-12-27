import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, POLICY_UPDATED } from '../../legal';

const linkStyle = { color: '#f0abfc', textDecoration: 'underline' } as const;

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: '#000', color: '#fff', padding: '20px 20px 60px' }}>
      <main style={{ maxWidth: '640px', margin: '0 auto' }}>
        <Link to="/" style={{ display: 'inline-block', color: '#999', fontSize: '14px', textDecoration: 'none', padding: '8px 0 20px' }}>
          ← NextUp Karaoke
        </Link>
        <h1 style={{ fontSize: '26px', fontWeight: 900, margin: '0 0 6px', letterSpacing: '-0.02em' }}>{title}</h1>
        <p style={{ fontSize: '13px', color: '#999', margin: '0 0 32px' }}>Last updated {POLICY_UPDATED}</p>
        {children}
      </main>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section style={{ margin: '0 0 28px', fontSize: '15px', lineHeight: 1.7, color: '#bbb' }}>
      <h2 style={{ margin: '0 0 10px', fontSize: '17px', fontWeight: 800, color: '#fff' }}>{heading}</h2>
      {children}
    </section>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p style={{ margin: '0 0 12px' }}>{children}</p>;
}

export function List({ children }: { children: ReactNode }) {
  return <ul style={{ margin: '0 0 12px', paddingLeft: '20px' }}>{children}</ul>;
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" style={linkStyle}>{children}</a>;
}

export function ContactAddress() {
  if (!CONTACT_EMAIL) return <strong style={{ color: '#facc15' }}>[contact address to be added]</strong>;
  return <a href={`mailto:${CONTACT_EMAIL}`} style={linkStyle}>{CONTACT_EMAIL}</a>;
}
