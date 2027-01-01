import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFoundPage({ title = 'This page is not in the book', to = '/', label = 'Go to the homepage' }) {
  usePageMeta({ title: 'Page not found', noindex: true });
  return (
    <section className="message-page">
      <h1>{title}</h1>
      <p>It may have moved, or the address may have a typo.</p>
      <Link to={to} className="button" viewTransition>{label}</Link>
    </section>
  );
}
