import { Link } from 'react-router-dom';

const BOOKS = [
  { to: '/projects', title: 'Projects', note: 'Things I have built', planet: 'ai', tone: 'sun' },
  { to: '/blog', title: 'Blog', note: 'What I am learning', planet: 'ml', tone: 'pink' },
  { to: '/journal', title: 'Personal Journal', note: 'For invited readers', planet: 'dl', tone: 'ink', strap: true },
  { to: '/contact', title: 'Contact', note: 'Write to me', planet: 'software', tone: 'blue' },
];

/** The sections of the site as books standing on a shelf. */
export default function Shelf() {
  return (
    <section className="shelf" aria-labelledby="shelf-title">
      <h2 id="shelf-title">Pick a book</h2>
      <ul>
        {BOOKS.map(({ to, title, note, planet, tone, strap }) => (
          <li key={to}>
            <Link to={to} className={`volume volume--${tone}`} viewTransition>
              <span className="volume__body">
                <span className="volume__pages" aria-hidden="true" />
                <span className="volume__spine" aria-hidden="true" />
                <span className="volume__cover">
                  <strong>{title}</strong>
                  <small>{note}</small>
                  <img src={`/art/planet-${planet}.webp`} alt="" width="720" height="720" loading="lazy" />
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
