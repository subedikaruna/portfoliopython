import { useCallback, useEffect, useMemo, useState } from 'react';
import { authed } from '../api';
import { SessionContext } from '../hooks/session';

/** Wraps only the journal and the studio, so public pages never set a cookie. */
export default function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);

  const run = useCallback(async (options) => {
    try {
      const next = await authed('auth/session/', options);
      setSession(next);
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    let current = true;
    authed('auth/session/').then(
      (data) => current && setSession(data),
      (e) => current && setError(e),
    );
    return () => { current = false; };
  }, []);

  const value = useMemo(() => ({
    session,
    error,
    refresh: () => run(),
    signIn: (credential) => run({ method: 'POST', body: { credential } }),
    signOut: () => {
      window.google?.accounts.id.disableAutoSelect();
      return run({ method: 'DELETE' });
    },
  }), [session, error, run]);

  return <SessionContext value={value}>{children}</SessionContext>;
}
