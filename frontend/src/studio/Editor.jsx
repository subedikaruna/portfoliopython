import { useEffect, useRef, useState } from 'react';
import { authed, journalImageUrl } from '../api';
import Markdown from '../journal/Markdown';
import ConfirmButton from './ConfirmButton';

const today = () => new Date().toLocaleDateString('en-CA');
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

async function uploadJournalImage(file) {
  const body = new FormData();
  body.append('image', file);
  return (await authed('studio/journal-images/', { method: 'POST', body })).id;
}

function initialValues(fields, item) {
  return Object.fromEntries(fields.map((f) => {
    if (item) return [f.name, f.type === 'bool' ? item[f.name] : item[f.name] ?? ''];
    return [f.name, f.initial === 'today' ? today() : f.initial ?? (f.type === 'bool' ? false : '')];
  }));
}

function FilePreview({ file }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const next = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL has to be created and revoked with the effect
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url && <img src={url} alt="" />;
}

function Field({ field, value, onChange, error }) {
  const { name, label, hint, type = 'text', max, required } = field;
  const id = `studio-${name}`;
  const area = useRef(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState(false);

  const upload = async (event, onUploaded) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setUploadError('');
    try {
      onUploaded(await uploadJournalImage(file));
    } catch (e) {
      setUploadError([e.data?.image ?? e.data ?? e.message].flat().join(' '));
    }
    setBusy(false);
  };

  const describedBy = [hint && `${id}-hint`, (error || uploadError) && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const common = { id, name, 'aria-describedby': describedBy, 'aria-invalid': Boolean(error) };
  let control;

  if (type === 'bool') {
    return (
      <div className="field field--check">
        <input {...common} type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        <label htmlFor={id}>{label}</label>
        {hint && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      </div>
    );
  }
  if (type === 'long' || type === 'journal') {
    control = preview
      ? <div className="field__preview flow"><Markdown>{value || 'Nothing to preview yet.'}</Markdown></div>
      : <textarea {...common} ref={area} rows={type === 'journal' ? 18 : 7} value={value} required={required} onChange={(e) => onChange(e.target.value)} />;
  } else if (type === 'image') {
    control = (
      <div className="field__image">
        {value instanceof File ? <FilePreview file={value} /> : value && <img src={value} alt="" />}
        <input {...common} type="file" accept={ACCEPT} onChange={(e) => e.target.files[0] && onChange(e.target.files[0])} />
        {value && <button type="button" className="text-button" onClick={() => onChange('')}>Remove image</button>}
      </div>
    );
  } else if (type === 'journal-image') {
    control = (
      <div className="field__image">
        {value && <img src={journalImageUrl(value)} alt="" />}
        <input {...common} type="file" accept={ACCEPT} disabled={busy} onChange={(e) => upload(e, onChange)} />
        {value && <button type="button" className="text-button" onClick={() => onChange('')}>Remove image</button>}
      </div>
    );
  } else {
    control = <input {...common} type={type} min={type === 'number' ? 0 : undefined} maxLength={max} value={value} required={required} onChange={(e) => onChange(e.target.value)} />;
  }

  const insert = (imageId) => {
    const at = area.current?.selectionStart ?? value.length;
    onChange(`${value.slice(0, at)}\n\n![Describe this image](journal:${imageId})\n\n${value.slice(at)}`);
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {type === 'journal' && (
        <div className="field__tools">
          <label className="text-button">
            {busy ? 'Uploading' : 'Insert an image'}
            <input type="file" className="sr-only" accept={ACCEPT} disabled={busy || preview} onChange={(e) => upload(e, insert)} />
          </label>
          <button type="button" className="text-button" onClick={() => setPreview(!preview)}>{preview ? 'Keep writing' : 'Preview'}</button>
        </div>
      )}
      {control}
      {(error || uploadError) && <p className="field__error" id={`${id}-error`}>{error || uploadError}</p>}
    </div>
  );
}

function Gallery({ project }) {
  const [images, setImages] = useState(project.gallery);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (event) => {
    const files = [...event.target.files];
    event.target.value = '';
    setBusy(true);
    setError('');
    for (const file of files) {
      const body = new FormData();
      body.append('project', project.id);
      body.append('image', file);
      body.append('sort_order', images.length);
      try {
        const saved = await authed('studio/gallery/', { method: 'POST', body });
        setImages((list) => [...list, saved]);
      } catch (e) {
        setError(`${file.name}: ${[e.data?.image ?? e.message].flat().join(' ')}`);
      }
    }
    setBusy(false);
  };
  const remove = async (id) => {
    try {
      await authed(`studio/gallery/${id}/`, { method: 'DELETE' });
      setImages((list) => list.filter((i) => i.id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <fieldset className="studio-gallery">
      <legend>Gallery</legend>
      <div>
        {images.map((i) => (
          <figure key={i.id}>
            <img src={i.image} alt="" />
            <ConfirmButton label="Remove" confirm="Remove it?" onConfirm={() => remove(i.id)} />
          </figure>
        ))}
      </div>
      <label className="button button--quiet">
        {busy ? 'Uploading' : 'Add images'}
        <input type="file" className="sr-only" multiple accept={ACCEPT} disabled={busy} onChange={add} />
      </label>
      {error && <p className="field__error" role="alert">{error}</p>}
    </fieldset>
  );
}

export default function Editor({ name, resource, item, onSaved, onCancel }) {
  const fields = resource.groups.flatMap((g) => g.fields);
  const [values, setValues] = useState(() => initialValues(fields, item));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const heading = useRef(null);

  useEffect(() => { heading.current.focus(); }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    const images = fields.filter((f) => f.type === 'image');
    const body = Object.fromEntries(fields.filter((f) => f.type !== 'image').map((f) => {
      const empty = values[f.name] === '';
      if (empty && (f.type === 'date' || f.type === 'journal-image')) return [f.name, null];
      return [f.name, empty && f.type === 'number' ? 0 : values[f.name]];
    }));
    const path = `studio/${name}/`;
    try {
      let saved = await authed(item ? `${path}${item.id}/` : path, { method: item ? 'PATCH' : 'POST', body });
      const files = images.filter((f) => values[f.name] instanceof File);
      const cleared = images.filter((f) => item?.[f.name] && values[f.name] === '');
      if (files.length || cleared.length) {
        const form = new FormData();
        files.forEach((f) => form.append(f.name, values[f.name]));
        form.append('clear_images', cleared.map((f) => f.name).join(','));
        try {
          saved = await authed(`${path}${saved.id}/`, { method: 'PATCH', body: form });
        } catch (e) {
          // The text is stored by now, so continue as an edit rather than creating it twice.
          e.saved = saved;
          throw e;
        }
      }
      onSaved(saved, { done: true });
    } catch (e) {
      const fieldErrors = e.status === 400 && e.data && !Array.isArray(e.data)
        ? Object.fromEntries(Object.entries(e.data).map(([k, v]) => [k, [v].flat().join(' ')])) : {};
      const text = e.saved ? 'The text was saved, but an image was not. Choose another image and save again.'
        : Object.keys(fieldErrors).length ? 'Some fields need another look.' : e.message;
      setErrors(fieldErrors);
      setMessage(text);
      setSaving(false);
      if (e.saved && !item) onSaved(e.saved, { done: false });
    }
  };

  return (
    <form className="editor" onSubmit={save}>
      <h2 ref={heading} tabIndex={-1}>{item ? item[resource.title] : `New ${resource.one}`}</h2>
      {resource.groups.map((group, i) => {
        const body = group.fields.map((f) => (
          <Field key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={(v) => setValues((all) => ({ ...all, [f.name]: v }))} />
        ));
        if (!group.legend) return <div key={i} className="editor__group">{body}</div>;
        return (
          <details key={group.legend} open={!group.collapsed || group.fields.some((f) => item?.[f.name])}>
            <summary>{group.legend}</summary>
            {body}
          </details>
        );
      })}
      {name === 'projects' && item && <Gallery project={item} />}
      {name === 'projects' && !item && <p className="field__hint">Save the project once to add gallery images.</p>}
      <div className="editor__bar">
        <button type="submit" className="button" disabled={saving}>{saving ? 'Saving' : 'Save'}</button>
        <button type="button" className="button button--quiet" onClick={onCancel}>Cancel</button>
        {message && <p role="alert">{message}</p>}
      </div>
    </form>
  );
}
