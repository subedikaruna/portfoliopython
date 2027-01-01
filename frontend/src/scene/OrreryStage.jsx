import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useMedia';
import { useTheme } from '../hooks/useTheme';
import { FIELDS } from './fields';

const Orrery = lazy(() => import('./Orrery'));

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
  componentDidCatch(error) { console.error('The 3D scene failed to start:', error); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** A sticky 3D backdrop behind `children`. Each child section is one camera stop.
 *  A rendered still stands in while loading, without WebGL, or with reduced motion. */
export default function OrreryStage({ title, children }) {
  const [theme] = useTheme();
  const reduced = useReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const stage = useRef(null);
  const progress = useRef(0);
  const drag = useRef(0);
  const grab = useRef(null);
  const interactive = webgl && !reduced;

  // Let the text paint before three.js starts downloading.
  useEffect(() => {
    const start = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = start(() => setIdle(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);

  useEffect(() => {
    const node = stage.current;
    const measure = () => {
      const stop = node.offsetHeight / (FIELDS.length + 1);
      progress.current = Math.min(FIELDS.length, Math.max(0, -node.getBoundingClientRect().top / stop));
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(node);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, []);

  const pick = (i) => document.getElementById(FIELDS[i].id)?.scrollIntoView({ behavior: 'smooth' });
  const live = interactive && ready;

  return (
    <div className={`stage${interactive ? '' : ' stage--still'}`} ref={stage}>
      {/* Under the canvas, so planets can pass in front of the letters. */}
      <div className="stage__title">{title}</div>
      <div
        className="stage__view"
        aria-hidden="true"
        onPointerDown={(e) => { grab.current = { x: e.clientX, from: drag.current }; }}
        onPointerMove={(e) => {
          if (grab.current) drag.current = grab.current.from - (e.clientX - grab.current.x) * 0.006;
        }}
        onPointerUp={() => { grab.current = null; }}
        onPointerLeave={() => { grab.current = null; }}
        onPointerCancel={() => { grab.current = null; }}
      >
        <img
          className={`stage__poster${live ? ' is-hidden' : ''}`}
          src={`/art/orrery-${theme === 'dark' ? 'night' : 'day'}.webp`}
          alt=""
          width="1600"
          height="900"
          fetchPriority="high"
        />
        {interactive && idle && (
          <SceneBoundary>
            <Suspense fallback={null}>
              <div className={`stage__canvas${live ? ' is-live' : ''}`}>
                <Orrery progress={progress} drag={drag} night={theme === 'dark'} active={active} onPick={pick} onReady={setReady} />
              </div>
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <div className="stage__content">{children}</div>
    </div>
  );
}
