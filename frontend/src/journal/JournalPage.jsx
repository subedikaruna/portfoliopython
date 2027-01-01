import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { authed } from '../api';
import { Failed, Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import { formatDate, splitTags } from '../text';

export default function JournalPage() {
  const { session, signOut, refresh } = useSession();
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(null);
  const [tag, setTag] = useState('');

  useEffect(() => {
    authed('journal/').then(setEntries, (e) => {
      setError(e);
      if (e.status === 401 || e.status === 403) refresh();
    });
  }, [refresh]);

  const tags = useMemo(() => [...new Set((entries ?? []).flatMap((e) => splitTags(e.tags)))].sort(), [entries]);
  const shown = (entries ?? []).filter((e) => !tag || splitTags(e.tags).includes(tag));

  return (
    <section className="desk page-fill">
      <div className="book book--opening">
        <div className="book__half book__half--left">
          <div className="title-page">
            <h1>Personal Journal</h1>
            <p>Karuna Subedi</p>
            <div className="title-page__foot">
              <p>{session.is_admin ? <Link to="/studio/journal">Write or edit entries</Link> : `Signed in as ${session.email}`}</p>
              <button type="button" className="text-button" onClick={signOut}>Sign out</button>
            </div>
          </div>
        </div>
        <div className="book__half book__half--right">
          <div className="entries">
            <div className="entries__head">
              <h2>Entries</h2>
              {tags.length > 0 && (
                <label className="select">
                  <span className="sr-only">Show entries about</span>
                  <select value={tag} onChange={(e) => setTag(e.target.value)}>
                    <option value="">Everything</option>
                    {tags.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
              )}
            </div>
            {!entries && !error && <Loading label="Turning to the first page" />}
            {error && <Failed error={error} />}
            {entries?.length === 0 && <p>Nothing has been published here yet.</p>}
            <ol>
              {shown.map((entry) => (
                <li key={entry.id}>
                  <Link to={`/journal/${entry.slug}`} viewTransition>
                    <h3>{entry.title}</h3>
                    {entry.description && <p>{entry.description}</p>}
                    <time dateTime={entry.published_at}>{formatDate(entry.published_at)}</time>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
