import { useCallback, useEffect, useState } from 'react';
import { authed } from '../api';
import { Failed, Loading } from '../components/Status';
import { clearData } from '../hooks/useData';
import ConfirmButton from './ConfirmButton';
import Editor from './Editor';

export default function ResourceSection({ name, resource }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null, 'new' or an item
  const [notice, setNotice] = useState('');

  const load = useCallback(() => authed(`studio/${name}/`).then(
    (list) => { setItems(list); setError(null); },
    setError,
  ), [name]);
  useEffect(() => { load(); }, [load]);

  const remove = async (item) => {
    try {
      await authed(`studio/${name}/${item.id}/`, { method: 'DELETE' });
      clearData();
      setNotice(`${item[resource.title]} was removed.`);
      load();
    } catch (e) {
      setNotice(e.message);
    }
  };

  if (editing) {
    return (
      <Editor
        name={name}
        resource={resource}
        item={editing === 'new' ? null : editing}
        onCancel={() => { setEditing(null); load(); }}
        onSaved={(saved, { done }) => {
          clearData();
          load();
          setNotice(done ? `${saved[resource.title]} was saved.` : '');
          setEditing(done ? null : saved);
        }}
      />
    );
  }

  return (
    <>
      <div className="studio__head">
        <h2>{resource.label}</h2>
        {items && !(resource.single && items.length) && (
          <button type="button" className="button" onClick={() => { setNotice(''); setEditing('new'); }}>Add {resource.one}</button>
        )}
      </div>
      {resource.intro && <p className="studio__intro">{resource.intro}</p>}
      <p className="studio__notice" role="status">{notice}</p>
      {!items && !error && <Loading />}
      {error && <Failed error={error} retry={load} />}
      {items?.length === 0 && <p>{resource.empty || 'Nothing here yet.'}</p>}
      <ul className="rows">
        {items?.map((item) => (
          <li key={item.id}>
            <div className="rows__main">
              <button type="button" className="rows__title" onClick={() => { setNotice(''); setEditing(item); }}>{item[resource.title]}</button>
              <p>{resource.status(item).filter(Boolean).join(', ')}</p>
            </div>
            {resource.public && item.published && <a href={resource.public(item)} target="_blank" rel="noreferrer">View</a>}
            {!resource.single && (
              <ConfirmButton label={resource.remove || 'Delete'} confirm={`${resource.remove || 'Delete'} for good?`} onConfirm={() => remove(item)} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
