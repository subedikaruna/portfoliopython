import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const LINKS = [
  { to: '/projects', label: 'Projects', note: 'Things I have built', tone: 'sun' },
  { to: '/blog', label: 'Blog', note: 'Articles, open to everyone', tone: 'pink' },
  { to: '/journal', label: 'Personal Journal', note: 'For invited readers', tone: 'blue' },
  { to: '/contact', label: 'Contact', note: 'Write to me', tone: 'tomato' },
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
      <Link to="/" className="nav__name" aria-label="Karuna Subedi, home" viewTransition>Karuna</Link>

      <nav className="nav__links" aria-label="Main">
        {LINKS.map(({ to, label }) => <NavLink key={to} to={to} viewTransition>{label}</NavLink>)}
      </nav>
      <ThemeButton />

      <button type="button" className="nav__open" onClick={show} aria-haspopup="dialog" aria-expanded={open}>
        Menu
      </button>

      {/* On small screens the links become a contents page that opens like a cover. */}
      <dialog ref={dialog} className="contents" aria-label="Contents" onClose={() => setOpen(false)}>
        <div className="contents__page">
          <div className="contents__top">
            <h2>Contents</h2>
            <button type="button" className="text-button" onClick={() => dialog.current.close()}>Close</button>
          </div>
          <nav aria-label="Contents">
            {[{ to: '/', label: 'Home', note: 'Where you start', tone: 'ink' }, ...LINKS].map(({ to, label, note, tone }) => (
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
