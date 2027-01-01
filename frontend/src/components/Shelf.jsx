import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';

const BOOKS = [
  { to: '/projects', title: 'Projects', note: 'Things I have built', art: '/art/toy-rocket.webp', tone: 'sun' },
  { to: '/blog', title: 'Blog', note: 'What I am learning', art: '/art/toy-star.webp', tone: 'pink' },
  { to: '/journal', title: 'Personal Journal', note: 'Private', tone: 'ink', strap: true },
  { to: '/contact', title: 'Contact', note: 'Write to me', art: '/art/me-smile.webp', tone: 'blue' },
];

/** The sections of the site as books standing on a shelf. */
export default function Shelf() {
  return (
    <section className="wrap shelf" aria-labelledby="shelf-title">
      <h2 id="shelf-title">Pick a book</h2>
      <ul>
        {BOOKS.map(({ to, title, note, art, tone, strap }) => (
          <li key={to}>
            <Link to={to} className={`volume volume--${tone}`} viewTransition>
              <span className="volume__body">
                <span className="volume__pages" aria-hidden="true" />
                <span className="volume__spine" aria-hidden="true" />
                <span className="volume__cover">
                  <strong>{title}</strong>
                  <small>{note}</small>
                  {art ? <img src={art} alt="" loading="lazy" /> : <LockKeyhole aria-hidden="true" />}
                  {strap && <i aria-hidden="true" />}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
