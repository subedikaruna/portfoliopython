import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMedia, useReducedMotion } from '../hooks/useMedia';

const TURN_MS = 850;

/** Lays content out in page-sized columns and turns through them like a book.
 *
 *  Every visible page is a window onto its own copy of the columns, shifted to a
 *  different one. A turning leaf shows one page on its front and another on its back.
 */
export default function PagedBook({ children }) {
  const spread = useMedia('(min-width: 900px)');
  const reduced = useReducedMotion();
  const perView = spread ? 2 : 1;
  const sizer = useRef(null);
  const flow = useRef(null);
  const swipe = useRef(null);
  const [page, setPage] = useState({ w: 0, h: 0, count: 1 });
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(0); // 1 forwards, -1 back

  const measure = useCallback(() => {
    if (!sizer.current || !flow.current) return;
    const w = sizer.current.clientWidth;
    const h = sizer.current.clientHeight;
    const count = Math.max(1, Math.round(flow.current.scrollWidth / w));
    setPage((p) => (p.w === w && p.h === h && p.count === count ? p : { w, h, count }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sizer.current);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [measure, page.w, page.h, spread, children]);

  const last = Math.max(0, (Math.ceil(page.count / perView) - 1) * perView);
  const current = Math.min(Math.floor(at / perView) * perView, last);

  const go = useCallback((direction) => {
    if (turn) return;
    const next = current + direction * perView;
    if (next < 0 || next > last) return;
    if (reduced) setAt(next);
    else setTurn(direction);
  }, [turn, current, perView, last, reduced]);

  useEffect(() => {
    if (!turn) return undefined;
    const id = setTimeout(() => {
      setAt(current + turn * perView);
      setTurn(0);
    }, TURN_MS);
    return () => clearTimeout(id);
  }, [turn, current, perView]);

  useEffect(() => {
    const key = (event) => {
      if (event.target.closest?.('input, textarea, select')) return;
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go]);

  const face = (n, side) => (
    <div className={`sheet sheet--${side}`} key={side}>
      {n >= 0 && n < page.count && page.w > 0 && (
        <>
          <div className="sheet__window">
            <div className="flow" style={{ width: page.w, height: page.h, columnWidth: page.w, transform: `translateX(${-n * page.w}px)` }}>
              {children}
            </div>
          </div>
          <span className="sheet__number">{n + 1}</span>
        </>
      )}
    </div>
  );

  // Pages lying flat underneath, and the two faces of the leaf in motion.
  let left = current;
  let right = current + 1;
  let leaf = null;
  if (spread) {
    if (turn === 1) { right = current + 3; leaf = [current + 1, current + 2]; }
    if (turn === -1) { left = current - 2; leaf = [current - 1, current]; }
  } else {
    right = turn === 1 ? current + 1 : current;
    if (turn === 1) leaf = [current, -1];
    if (turn === -1) leaf = [current - 1, -1];
  }

  return (
    <div className="paged">
      <div
        className={`book book--paged${spread ? '' : ' book--single'}`}
        aria-hidden="true"
        onPointerDown={(e) => { swipe.current = e.clientX; }}
        onPointerUp={(e) => {
          const moved = e.clientX - (swipe.current ?? e.clientX);
          if (Math.abs(moved) > 50 && !window.getSelection()?.toString()) go(moved < 0 ? 1 : -1);
        }}
      >
        {spread && face(left, 'left')}
        {face(right, 'right')}
        {leaf && (
          <div className={`leaf leaf--${turn === 1 ? 'next' : 'back'}`} style={{ animationDuration: `${TURN_MS}ms` }}>
            <div className="leaf__face">{face(leaf[0], 'right')}</div>
            <div className="leaf__face leaf__face--back">{face(leaf[1], 'left')}</div>
          </div>
        )}
        {/* Off-screen copy used for measuring. */}
        <div className="sheet sheet--right sheet--sizer">
          <div className="sheet__window" ref={sizer}>
            <div className="flow" ref={flow} style={{ width: page.w || '100%', height: page.h || '100%', columnWidth: page.w || undefined }} onLoadCapture={measure}>
              {children}
            </div>
          </div>
        </div>
      </div>
      <div className="paged__controls">
        <button type="button" onClick={() => go(-1)} disabled={current === 0} aria-label="Previous page"><ChevronLeft aria-hidden="true" /></button>
        <span aria-live="polite">
          {perView === 2 && current + 2 <= page.count ? `Pages ${current + 1} and ${current + 2}` : `Page ${current + 1}`} of {page.count}
        </span>
        <button type="button" onClick={() => go(1)} disabled={current >= last} aria-label="Next page"><ChevronRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
