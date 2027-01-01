import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const LINKS = [
  { to: '/projects', label: 'Projects', note: 'Things I have built', tone: 'ink' },
  { to: '/blog', label: 'Blog', note: 'Articles, open to everyone', tone: 'vermilion' },
  { to: '/journal', label: 'Personal Journal', note: 'For invited readers', tone: 'cobalt' },
  { to: '/contact', label: 'Contact', note: 'Write to me', tone: 'leaf' },
];

function ThemeButton() {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" className="theme-button" onClick={toggle} aria-label={dark ? 'Switch to day' : 'Switch to night'}>
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

export default function Navbar() {
  const dialog = useRef(null);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { dialog.current?.close(); }, [pathname]);

  const show = () => {
    dialog.current.showModal();
    setOpen(true);
  };

  return (
    <header className="nav">
      <Link to="/" className="nav__name" viewTransition>Karuna Subedi</Link>

      <nav className="ribbons" aria-label="Main">
        {LINKS.map(({ to, label, tone }) => (
          <NavLink key={to} to={to} className={`ribbon ribbon--${tone}`} viewTransition>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <ThemeButton />

      <button type="button" className="ribbon ribbon--ink nav__open" onClick={show} aria-haspopup="dialog" aria-expanded={open}>
        <span>Contents</span>
      </button>

      {/* On small screens the ribbons become a contents page that opens like a cover. */}
      <dialog ref={dialog} className="contents" aria-label="Contents" onClose={() => setOpen(false)}>
        <div className="contents__page">
          <div className="contents__top">
            <h2>Contents</h2>
            <button type="button" className="text-button" onClick={() => dialog.current.close()}>Close</button>
          </div>
          <nav aria-label="Contents">
            {[{ to: '/', label: 'Home', note: 'Where you start', tone: 'marigold' }, ...LINKS].map(({ to, label, note, tone }) => (
              <NavLink key={to} to={to} end={to === '/'} className={`contents__row tone-${tone}`} onClick={() => dialog.current.close()} viewTransition>
                <strong>{label}</strong>
                <small>{note}</small>
              </NavLink>
            ))}
          </nav>
        </div>
      </dialog>
    </header>
  );
}
