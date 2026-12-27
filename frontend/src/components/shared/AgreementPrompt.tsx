import { useAgreement } from '../../context/AgreementContext';
import { AgreementLine } from './LegalLinks';

/** Shown to people who reach a party without passing the host or join buttons. */
export function AgreementPrompt() {
  const { agree } = useAgreement();
  return (
    <div style={{
      minHeight: '100vh',
      background: '#000',
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.02em' }}>
            NextUp Karaoke
          </h1>
          <p style={{ color: '#ddd', margin: 0, fontSize: '16px', lineHeight: 1.5 }}>
            Please review how NextUp handles your information before you continue.
          </p>
        </div>
        <button
          onClick={agree}
          style={{
            width: '100%',
            padding: '18px',
            background: '#fff',
            color: '#000',
            border: 'none',
            borderRadius: '12px',
            fontSize: '18px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          Agree and continue
        </button>
        <AgreementLine action="continuing" />
      </div>
    </div>
  );
}
