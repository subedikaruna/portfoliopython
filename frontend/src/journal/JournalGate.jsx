import { Link, Outlet, useOutletContext } from 'react-router-dom';
import GoogleButton from '../components/GoogleButton';
import SessionProvider from '../components/SessionProvider';
import { Failed, Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import { usePageMeta } from '../hooks/usePageMeta';

function ClosedBook({ locked = false }) {
  return (
    <div className={`closed-book${locked ? ' closed-book--locked' : ''}`} aria-hidden="true">
      <div className="closed-book__body">
        <div className="closed-book__back" />
        <div className="closed-book__pages" />
        <div className="closed-book__cover">
          <span>Personal<br />Journal</span>
          <small>Karuna Subedi</small>
        </div>
        {locked && <div className="closed-book__strap"><i /></div>}
      </div>
    </div>
  );
}

/** Decides what to show. The server makes the same decision for every journal request. */
function Gate() {
  const { session, error, refresh, signOut } = useSession();
  const context = useOutletContext();
  usePageMeta({ title: 'Personal Journal', description: 'A private journal for invited readers.', noindex: true });

  if (session?.can_read_journal) return <Outlet context={context} />;

  return (
    <section className="desk page-fill">
      <div className="wrap desk__gate">
        <ClosedBook locked={Boolean(session?.email)} />
        <div className="desk__text">
          {!session && !error && <Loading label="Opening the journal" />}
          {!session && error && <Failed error={error} retry={refresh} />}
          {session && !session.email && (
            <>
              <h1>Personal Journal</h1>
              <p>This is where I write for people I know. If I have added your Gmail address, sign in and start reading.</p>
              <GoogleButton />
            </>
          )}
          {session?.email && (
            <>
              <h1>This journal is private</h1>
              <p>You are signed in as <strong>{session.email}</strong>, which is not on the reader list. If you think it should be, write to me and I can add you.</p>
              <div className="actions">
                <Link to="/contact" className="button" viewTransition>Ask for access</Link>
                <button type="button" className="button button--quiet" onClick={signOut}>Sign out</button>
              </div>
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
