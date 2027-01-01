import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { authed, journalImageUrl } from '../api';
import { Failed, Loading } from '../components/Status';
import { useSession } from '../hooks/session';
import NotFoundPage from '../pages/NotFoundPage';
import { formatDate, splitTags } from '../text';
import Markdown from './Markdown';
import PagedBook from './PagedBook';

function Entry({ entry, inBook }) {
  const Title = inBook ? 'p' : 'h1';
  return (
    <>
      <Title className="entry-title">{entry.title}</Title>
      <p className="entry-date">{[formatDate(entry.published_at), ...splitTags(entry.tags)].join(', ')}</p>
      {entry.cover && <img className="entry-cover" src={journalImageUrl(entry.cover)} alt="" />}
      <Markdown focusable={!inBook}>{entry.body}</Markdown>
    </>
  );
}

function Reader({ slug }) {
  const { refresh } = useSession();
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState('book');

  useEffect(() => {
    authed(`journal/${slug}/`).then(setEntry, (e) => {
      setError(e);
      if (e.status === 401 || e.status === 403) refresh();
    });
  }, [slug, refresh]);

  const pages = useMemo(() => entry && <Entry entry={entry} inBook />, [entry]);

  if (error?.status === 404) return <NotFoundPage title="That entry is not here" to="/journal" label="Back to the journal" />;
  return (
    <section className="desk page-fill">
      <div className="desk__bar">
        <Link to="/journal" className="back" viewTransition><ArrowLeft size={16} aria-hidden="true" /> All entries</Link>
        {entry && (
          <button type="button" className="text-button" onClick={() => setView(view === 'book' ? 'scroll' : 'book')}>
            {view === 'book' ? 'Read as one long page' : 'Read as a book'}
          </button>
        )}
      </div>
      {!entry && !error && <Loading label="Finding the page" />}
      {error && <Failed error={error} />}
      {entry && view === 'book' && (
        <>
          <PagedBook>{pages}</PagedBook>
          {/* The book is visual only. Screen readers get the entry as ordinary text. */}
          <article className="sr-only"><Entry entry={entry} inBook={false} /></article>
        </>
      )}
      {entry && view === 'scroll' && <article className="long-page flow"><Entry entry={entry} inBook={false} /></article>}
    </section>
  );
}

export default function JournalEntryPage() {
  const { slug } = useParams();
  return <Reader key={slug} slug={slug} />;
}
