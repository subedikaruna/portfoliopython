import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { submitContact } from '../api';

const EMPTY = { name: '', email: '', subject: '', message: '', website: '' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function check(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter an email address, such as name@example.com.';
  if (!values.subject.trim()) errors.subject = 'Add a subject.';
  if (values.message.trim().length < 10) errors.message = 'Write at least 10 characters.';
  return errors;
}

/** `handle.current.ask(subject)` starts a message with that subject, keeping anything already written. */
export default function ContactForm({ handle }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ step: 'writing' });
  const form = useRef(null);
  const result = useRef(null);

  useEffect(() => {
    if (state.step === 'sent' || state.step === 'failed') result.current?.focus();
  }, [state.step]);

  useImperativeHandle(handle, () => ({
    ask(subject) {
      setValues((v) => ({ ...v, subject: v.subject || subject }));
      setState({ step: 'writing' });
      setTimeout(() => form.current?.elements.name.focus());
    },
  }), []);

  const change = (event) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const fail = (found) => {
    setErrors(found);
    form.current.elements[Object.keys(found)[0]]?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = check(values);
    if (Object.keys(found).length) return fail(found);
    setState({ step: 'sending' });
    try {
      await submitContact(values);
      setState({ step: 'sent', email: values.email });
      setValues(EMPTY);
    } catch (error) {
      if (error.status === 400 && error.data) {
        setState({ step: 'writing' });
        return fail(Object.fromEntries(Object.entries(error.data).map(([k, v]) => [k, [v].flat().join(' ')])));
      }
      setState({ step: 'failed', message: error.message });
      if (error.data?.saved) setValues(EMPTY);
    }
    return undefined;
  };

  if (state.step === 'sent') {
    return (
      <div className="letter letter--sent" ref={result} tabIndex={-1} role="status">
        <h3>Your message is in my inbox</h3>
        <p>Thank you for writing. I will reply to {state.email}.</p>
        <button type="button" className="text-button" onClick={() => setState({ step: 'writing' })}>Write another message</button>
      </div>
    );
  }

  const field = (name, label, props = {}) => {
    const Tag = props.rows ? 'textarea' : 'input';
    return (
      <div className={`field field--${name}`}>
        <label htmlFor={`contact-${name}`}>{label}</label>
        <Tag
          id={`contact-${name}`}
          name={name}
          value={values[name]}
          onChange={change}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `contact-${name}-error` : undefined}
          required
          {...props}
        />
        {errors[name] && <p className="field__error" id={`contact-${name}-error`}>{errors[name]}</p>}
      </div>
    );
  };

  return (
    <form className="letter" ref={form} onSubmit={submit} noValidate>
      {field('name', 'Full name', { autoComplete: 'name', maxLength: 100 })}
      {field('email', 'Email address', { type: 'email', autoComplete: 'email', maxLength: 254 })}
      {field('subject', 'Subject', { maxLength: 200 })}
      {field('message', 'Message', { rows: 6, maxLength: 5000 })}
      <div className="hp" aria-hidden="true">
        <label htmlFor="contact-website">Leave this empty</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={change} />
      </div>
      <button type="submit" className="button" disabled={state.step === 'sending'}>
        {state.step === 'sending' ? 'Sending' : 'Send message'}
      </button>
      {state.step === 'failed' && <p className="notice" ref={result} tabIndex={-1} role="alert">{state.message}</p>}
    </form>
  );
}
