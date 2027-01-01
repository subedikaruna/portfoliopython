import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import GoogleButton from '../components/GoogleButton';
import SessionProvider from '../components/SessionProvider';
import { Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import { usePageMeta } from '../hooks/usePageMeta';
import Messages from './Messages';
import ResourceSection from './ResourceSection';
import { RESOURCES, SECTIONS } from './resources';

/** What everyone but the admin sees: Karuna behind a hanging sign, the way back, and the admin's own way in. */
function Door({ session, error, retry, signOut }) {
  return (
    <section className="wrap page-top page-fill door" aria-labelledby="door-title">
      <div className="door__scene" aria-hidden="true">
        <img src="/art/me-blink-1300.webp" alt="" width="1300" height="1170" />
        <div className="door__sign"><strong>Admin only</strong><span>that’s me!</span></div>
      </div>
      <div className="door__text">
        <h1 id="door-title">Sorry, only the admin gets in here</h1>
        <p>This is my studio, where I add projects and write posts. Everything I make for you is already out on the site.</p>
        <div className="actions">
          <Link to="/" className="button" viewTransition>Back to the site</Link>
          <Link to="/projects" className="button button--quiet" viewTransition>See my projects</Link>
        </div>
        <div className="door__key">
          {session?.email ? (
            <>
              <p>You are signed in as <strong>{session.email}</strong>, which is not the admin account.</p>
              <button type="button" className="text-button" onClick={signOut}>Sign out</button>
            </>
          ) : session ? (
            <><p>Are you the admin? Sign in with your Google account.</p><GoogleButton /></>
          ) : (
            <>
              <p role="alert">Admin sign-in is not available right now. {error.message}</p>
              <button type="button" className="text-button" onClick={retry}>Try again</button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Hides the forms from everyone else. The API refuses their requests regardless. */
function Studio() {
  const { section = 'messages' } = useParams();
  const { session, error, refresh, signOut } = useSession();
  usePageMeta({ title: 'Studio', noindex: true });

  if (!session && !error) return <div className="page-top page-fill"><Loading label="Opening the studio" /></div>;
  if (!session?.is_admin) return <Door session={session} error={error} retry={refresh} signOut={signOut} />;
  if (!SECTIONS.includes(section)) return <Navigate to="/studio" replace />;

  return (
    <div className="studio page-top">
      <aside>
        <h1>Studio</h1>
        <nav aria-label="Studio sections">
          {SECTIONS.map((name) => (
            <NavLink key={name} to={name === 'messages' ? '/studio' : `/studio/${name}`} end={name === 'messages'}>
              {RESOURCES[name]?.label ?? 'Messages'}
            </NavLink>
          ))}
        </nav>
        <p>{session.email}</p>
        <button type="button" className="text-button" onClick={signOut}>Sign out</button>
      </aside>
      <div className="studio__main">
        {section === 'messages' ? <Messages /> : <ResourceSection key={section} name={section} resource={RESOURCES[section]} />}
      </div>
    </div>
  );
}

export default function StudioPage() {
  return <SessionProvider><Studio /></SessionProvider>;
}
