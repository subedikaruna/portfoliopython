import { useCallback, useEffect, useState } from 'react';
import { authed } from '../api';
import { Failed, Loading } from '../components/Status';
import ConfirmButton from './ConfirmButton';

export default function Messages() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [archived, setArchived] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(() => authed('studio/messages/').then(setItems, setError), []);
  useEffect(() => { load(); }, [load]);

  const act = async (done, ...request) => {
    try {
      await authed(...request);
      setNotice(done);
      await load();
    } catch (e) {
      setNotice(e.message);
    }
  };

  const shown = items?.filter((m) => m.archived === archived);
  return (
    <>
      <div className="studio__head">
        <h2>{archived ? 'Archived messages' : 'Messages'}</h2>
        <button type="button" className="text-button" onClick={() => setArchived(!archived)}>{archived ? 'Show the inbox' : 'Show archived'}</button>
      </div>
      <p className="studio__notice" role="status">{notice}</p>
      {!items && !error && <Loading />}
      {error && <Failed error={error} />}
      {shown?.length === 0 && <p>{archived ? 'Nothing is archived.' : 'No messages. New ones from the contact form appear here.'}</p>}
      <div className="messages">
        {shown?.map((m) => (
          <details key={m.id}>
            <summary>
              <strong>{m.subject}</strong>
              <span>{m.name}, {new Date(m.sent_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              {!m.email_delivered && <em>Not emailed</em>}
            </summary>
            <p className="prose">{m.message}</p>
            <div className="actions">
              <a className="button button--quiet" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>Reply to {m.email}</a>
              {!m.email_delivered && <button type="button" className="text-button" onClick={() => act('The email was sent.', `studio/messages/${m.id}/resend/`, { method: 'POST' })}>Send the email again</button>}
              <button type="button" className="text-button" onClick={() => act(m.archived ? 'Moved to the inbox.' : 'Archived.', `studio/messages/${m.id}/`, { method: 'PATCH', body: { archived: !m.archived } })}>{m.archived ? 'Move to inbox' : 'Archive'}</button>
              <ConfirmButton label="Delete" confirm="Delete for good?" onConfirm={() => act('Deleted.', `studio/messages/${m.id}/`, { method: 'DELETE' })} />
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
