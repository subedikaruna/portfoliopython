import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from '../hooks/useMedia';
import { FIELDS } from './fields';

const Planets = lazy(() => import('./Planets'));
const LETTERS = [...'KARUNA'];
const COLORS = [FIELDS[0].bg, ...FIELDS.map((f) => f.bg)];
const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function hasWebGL() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('The 3D scene failed to start:', error); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Letters near the pointer widen and the others give way, so the word keeps its length. */
function stretch(event, box) {
  if (event.pointerType !== 'mouse') return;
  const letters = [...box.children];
  const { top, bottom } = box.getBoundingClientRect();
  if (event.clientY < top || event.clientY > bottom) {
    letters.forEach((letter) => letter.style.removeProperty('--wide'));
    return;
  }
  const pull = letters.map((letter) => {
    const { left, width } = letter.getBoundingClientRect();
    return Math.exp(-(((event.clientX - left - width / 2) / (window.innerWidth * 0.13)) ** 2)) + 0.06;
  });
  const total = pull.reduce((a, b) => a + b);
  letters.forEach((letter, i) => letter.style.setProperty('--wide', 62 + Math.min(63, (pull[i] / total) * 96)));
}

/** Where the character stands. Her feet are out of sight behind the moon. */
function place(width, height, s) {
  const portrait = width / height < 0.9;
  const h = Math.min(height * (portrait ? 0.5 : 0.76), width * 1.02);
  const bottom = height * (portrait ? 0.7 : 0.93);
  return { height: h, top: bottom - h + ease(s / 0.75) * height * 0.9 };
}

/** The opening: Karuna on a moon with her four fields in orbit, then one screen per planet.
 *  Without WebGL, or with reduced motion, the same content is laid out as still pictures. */
export default function OrbitStage({ children }) {
  const reduced = useReducedMotion();
  const [webgl, setWebgl] = useState(hasWebGL);
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const stage = useRef(null);
  const view = useRef(null);
  const progress = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const live = webgl && !reduced;

  // Let the text and the character paint before three.js starts downloading.
  useEffect(() => {
    const start = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = start(() => setIdle(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);

  /** Draws the page's own layers for a scroll position. The 3D scene calls it every frame. */
  const paint = useCallback((s, x = 0) => {
    const node = view.current;
    const width = node.clientWidth;
    const height = node.clientHeight;
    const figure = { ...place(width, height, s), x: x * -8 };
    const person = node.querySelector('.orbit__person');
    person.style.height = `${figure.height}px`;
    person.style.transform = `translate(calc(-50% + ${figure.x}px), ${figure.top}px)`;

    const away = ease(s / 0.8);
    const name = node.querySelector('.orbit__name');
    name.style.transform = `translateY(${-away * 90}svh)`;
    name.style.visibility = s < 0.8 ? 'visible' : 'hidden';

    const from = Math.min(FIELDS.length, Math.max(0, Math.floor(s)));
    const wipe = node.querySelector('.orbit__wipe');
    node.style.backgroundColor = COLORS[from];
    wipe.style.backgroundColor = COLORS[Math.min(FIELDS.length, from + 1)];
    wipe.style.clipPath = `circle(${ease((s - from - 0.25) / 0.45) * 160}vmax at 60% 130%)`;

    node.querySelectorAll('.orbit__word').forEach((word, i) => {
      const local = s - (i + 1);
      const shown = Math.abs(local) < 0.55;
      word.style.visibility = shown ? 'visible' : 'hidden';
      if (shown) word.style.transform = `translate(${-local * 55}vw, ${local * -12}svh)`;
      word.style.opacity = ease((0.52 - Math.abs(local)) / 0.27);
    });
    return figure;
  }, []);

  useEffect(() => {
    if (!live) return undefined;
    const node = stage.current;
    const measure = () => {
      const stop = node.offsetHeight / (FIELDS.length + 1);
      progress.current = Math.min(FIELDS.length, Math.max(0, -node.getBoundingClientRect().top / stop));
      if (!ready) paint(progress.current);
    };
    const point = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (progress.current < 0.6) stretch(e, view.current.querySelector('.orbit__letters'));
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', point, { passive: true });
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(node);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', point);
      observer.disconnect();
    };
  }, [live, ready, paint]);

  const pick = (i) => document.getElementById(FIELDS[i].id)?.scrollIntoView({ behavior: 'smooth' });
  const fail = () => setWebgl(false);

  return (
    <div className={`orbit${live ? '' : ' orbit--still'}`} ref={stage}>
      <div className="orbit__view" ref={view}>
        <div className="orbit__wipe" />
        <h1 className="orbit__name" aria-label="Karuna Subedi">
          <span className="orbit__letters" aria-hidden="true">
            {LETTERS.map((letter, i) => <span key={i}>{letter}</span>)}
          </span>
          <span className="orbit__surname" aria-hidden="true">Subedi</span>
        </h1>
        {live && FIELDS.map((field) => (
          <div className="orbit__word" key={field.id} style={{ color: field.fg }} aria-hidden="true">
            {field.name.split(' ').map((part) => <span key={part}>{part}</span>)}
          </div>
        ))}
        <img className="orbit__person" src={reduced ? '/art/karuna.webp' : '/art/karuna-wave.webp'} alt="" width="600" height="540" fetchPriority="high" />
        {!live && <img className="orbit__moon" src="/art/planet-dl.webp" alt="" width="720" height="720" />}
        {live && idle && (
          <SceneBoundary onFail={fail}>
            <Suspense fallback={null}>
              <div className={`orbit__canvas${ready ? ' is-live' : ''}`} aria-hidden="true">
                <Planets progress={progress} pointer={pointer} paint={paint} active={active} onPick={pick} onReady={(ok) => (ok ? setReady(true) : fail())} />
              </div>
            </Suspense>
          </SceneBoundary>
        )}
      </div>

      <div className="orbit__content">
        <section className="stop stop--hero">{children}</section>
        {FIELDS.map((field) => (
          <section className="stop" id={field.id} key={field.id} style={{ '--stop': field.bg, color: field.fg }}>
            <div className="stop__text">
              <h2>{field.name}</h2>
              <p>{field.text}</p>
              <a className="button" href={field.link.href} target="_blank" rel="noreferrer">
                {field.link.label} <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
            {!live && <img src={`/art/planet-${field.id}.webp`} alt="" width="720" height="720" loading="lazy" />}
          </section>
        ))}
      </div>
    </div>
  );
}
