import { Navigate, NavLink, useParams } from 'react-router-dom';
import GoogleButton from '../components/GoogleButton';
import SessionProvider from '../components/SessionProvider';
import { Failed, Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import { usePageMeta } from '../hooks/usePageMeta';
import Messages from './Messages';
import ResourceSection from './ResourceSection';
import { RESOURCES, SECTIONS } from './resources';

/** Hides the forms from everyone else. The API refuses their requests regardless. */
function Studio() {
  const { section = 'messages' } = useParams();
  const { session, error, refresh, signOut } = useSession();
  usePageMeta({ title: 'Studio', noindex: true });

  if (!session) {
    return <div className="page-top page-fill">{error ? <Failed error={error} retry={refresh} /> : <Loading label="Opening the studio" />}</div>;
  }
  if (!session.is_admin) {
    return (
      <section className="message-page">
        <h1>Studio</h1>
        {session.email ? (
          <>
            <p>{session.email} does not manage this site.</p>
            <button type="button" className="button" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <>
            <p>Sign in with the owner’s Google account to manage this site.</p>
            <GoogleButton />
          </>
        )}
      </section>
    );
  }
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
