import { useEffect, useRef, useState } from 'react';
import { useSession } from '../hooks/session';
import { useTheme } from '../hooks/useTheme';

let loader;
function loadGoogle() {
  loader ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => { loader = undefined; reject(new Error('blocked')); };
    document.head.append(script);
  });
  return loader;
}

export default function GoogleButton() {
  const { session, error, signIn } = useSession();
  const [theme] = useTheme();
  const [blocked, setBlocked] = useState(false);
  const holder = useRef(null);
  const clientId = session?.google_client_id;

  useEffect(() => {
    if (!clientId) return undefined;
    let current = true;
    loadGoogle().then((google) => {
      if (!current || !holder.current) return;
      google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => signIn(credential) });
      holder.current.replaceChildren();
      google.accounts.id.renderButton(holder.current, {
        theme: theme === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'rectangular', text: 'continue_with',
      });
    }, () => current && setBlocked(true));
    return () => { current = false; };
  }, [clientId, signIn, theme]);

  return (
    <div className="google-button">
      {clientId && <div ref={holder} />}
      {session && !clientId && <p className="notice">Google sign-in has not been switched on yet.</p>}
      {blocked && <p className="notice" role="alert">Google sign-in could not load. An ad blocker may be stopping it.</p>}
      {error && <p className="notice" role="alert">{error.message}</p>}
    </div>
  );
}
