import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { POLICY_VERSION } from '../legal';

const AGREED_KEY = 'nextup_policy_agreed';

interface AgreementContextValue {
  agreed: boolean;
  agree: () => void;
}

const AgreementContext = createContext<AgreementContextValue | null>(null);

export function AgreementProvider({ children }: { children: ReactNode }) {
  const [agreed, setAgreed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AGREED_KEY) === POLICY_VERSION;
    } catch {
      return false;
    }
  });

  const agree = () => {
    setAgreed(true);
    try {
      localStorage.setItem(AGREED_KEY, POLICY_VERSION);
    } catch {
      // Storage is blocked: the agreement still holds until the page is closed.
    }
  };

  return (
    <AgreementContext.Provider value={{ agreed, agree }}>
      {children}
    </AgreementContext.Provider>
  );
}

export function useAgreement(): AgreementContextValue {
  const ctx = useContext(AgreementContext);
  if (!ctx) throw new Error('useAgreement must be used within AgreementProvider');
  return ctx;
}
