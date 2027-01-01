import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useMedia';

/** Karuna's animated character. Waves once when scrolled into view, and again on click. */
export default function Avatar() {
  const reduced = useReducedMotion();
  const node = useRef(null);
  const [wave, setWave] = useState(0);

  useEffect(() => {
    if (reduced) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setWave(1);
      observer.disconnect();
    }, { threshold: 0.4 });
    observer.observe(node.current);
    return () => observer.disconnect();
  }, [reduced]);

  // A new query string makes the browser play the one-shot animation from the start.
  const src = wave ? `/art/karuna-wave.webp?play=${wave % 2}` : '/art/karuna.webp';
  return (
    <button type="button" className="avatar" ref={node} onClick={() => setWave((n) => n + 1)} aria-label="Say hello to Karuna">
      <img src="/art/karuna.webp" alt="" width="600" height="540" className={wave ? 'is-hidden' : ''} loading="lazy" />
      {wave > 0 && <img key={wave} src={src} alt="" width="600" height="540" />}
    </button>
  );
}
