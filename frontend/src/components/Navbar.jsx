import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects' },
  { to: '/blog', label: 'Blog' },
  { to: '/journal', label: 'Personal Journal' },
];

function ThemeButton() {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" className="nav__icon" onClick={toggle} aria-label={dark ? 'Switch to day' : 'Switch to night'}>
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

/** Links with one highlight that slides to the link under the pointer, then back to the current page. */
function Links({ pathname }) {
  const list = useRef(null);
  const [spot, setSpot] = useState(null);
  const moveTo = useCallback((link) => setSpot(link ? { left: link.offsetLeft, width: link.offsetWidth } : null), []);
  const rest = useCallback(() => moveTo(list.current?.querySelector('.active')), [moveTo]);

  // Measured again when the bar changes width, as when the font arrives or the window is resized.
  useLayoutEffect(() => {
    rest();
    const observer = new ResizeObserver(rest);
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [pathname, rest]);

  return (
    <nav className="nav__links" aria-label="Main" ref={list} onPointerLeave={rest}>
      <i className="nav__spot" style={spot ? { translate: `${spot.left}px 0`, width: spot.width } : { opacity: 0 }} />
      {LINKS.map(({ to, label, end }) => (
        <NavLink key={to} to={to} end={end} onPointerEnter={(e) => moveTo(e.currentTarget)} viewTransition>{label}</NavLink>
      ))}
    </nav>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const bar = useRef(null);
  const toggle = useRef(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => { if (e.key === 'Escape') { close(); toggle.current.focus(); } };
    const outside = (e) => { if (!bar.current.contains(e.target)) close(); };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', outside); };
  }, [open]);

  return (
    <header className={`nav${open ? ' is-open' : ''}`} ref={bar}>
      <div className="nav__bar">
        <Link to="/" className="nav__name" aria-label="Karuna Subedi, home" onClick={close} viewTransition>
          <img src="/art/logo.webp" alt="" width="192" height="192" /><span>Karuna</span>
        </Link>
        <Links pathname={pathname} />
        <div className="nav__end">
          <ThemeButton />
          <NavLink to="/contact" className="nav__cta" onClick={close} viewTransition>Say hi</NavLink>
          <button type="button" className="nav__icon nav__toggle" ref={toggle} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="nav-panel" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {/* On small screens the same bar grows to show the links. */}
      <div className="nav__panel" id="nav-panel" inert={!open}>
        <nav aria-label="Menu">
          {[...LINKS, { to: '/contact', label: 'Contact' }].map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} onClick={close} viewTransition>{label}</NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
