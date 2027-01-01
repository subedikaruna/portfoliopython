import { LockKeyhole } from 'lucide-react';
import { Link, Outlet, useOutletContext } from 'react-router-dom';
import GoogleButton from '../components/GoogleButton';
import SessionProvider from '../components/SessionProvider';
import { Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import { usePageMeta } from '../hooks/usePageMeta';

function ClosedBook() {
  return (
    <div className="closed-book" aria-hidden="true">
      <div className="closed-book__body">
        <div className="closed-book__back" />
        <div className="closed-book__pages" />
        <div className="closed-book__cover">
          <span>Personal<br />Journal</span>
          <small>Karuna Subedi</small>
        </div>
        <div className="closed-book__strap"><i /></div>
      </div>
    </div>
  );
}

/** Decides what to show. The server makes the same decision for every journal request. */
function Gate() {
  const { session, error, refresh, signOut } = useSession();
  const context = useOutletContext();
  usePageMeta({ title: 'Personal Journal', description: 'A private journal.', noindex: true });

  if (session?.can_read_journal) return <Outlet context={context} />;

  return (
    <section className="desk page-fill">
      <div className="wrap desk__gate">
        <ClosedBook />
        <div className="desk__text">
          {!session && !error && <Loading label="Opening the journal" />}
          {(session || error) && (
            <>
              <h1>Some pages stay private</h1>
              <p>This is my personal journal. Everything I want to share is on the blog; what I write here stays under lock and key.</p>
              {session?.email && <p>You are signed in as <strong>{session.email}</strong>, and this account cannot open it.</p>}
              <p className="desk__keys">
                <span aria-hidden="true"><img src="/art/logo.webp" alt="" width="192" height="192" /><i><LockKeyhole size={20} /></i></span>
                Private, and kept that way.
              </p>
              {session?.email ? (
                <div className="actions">
                  <Link to="/blog" className="button" viewTransition>Read my blog</Link>
                  <button type="button" className="button button--quiet" onClick={signOut}>Sign out</button>
                </div>
              ) : session ? (
                <div className="desk__signin"><p>Sign in to open the journal.</p><GoogleButton /></div>
              ) : (
                <div className="desk__signin">
                  <p role="alert">Sign-in is not available right now. {error.message}</p>
                  <button type="button" className="button button--quiet" onClick={refresh}>Try again</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function JournalGate() {
  return <SessionProvider><Gate /></SessionProvider>;
}
