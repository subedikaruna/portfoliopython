import { useEffect, useState } from 'react';

/** Karuna's avatar, cut out at 2400, 1300 and 800 pixels wide. */
const POSES = ['idle', 'blink', 'laugh'];

/** Leans in at the corner, blinks now and then, and laughs when clicked. The poses are stacked, so none loads late. */
export default function Me({ still }) {
  const [pose, setPose] = useState('idle');

  useEffect(() => {
    if (still && pose === 'idle') return undefined;
    const wait = { idle: 2400 + Math.random() * 2400, blink: 140, laugh: 1400 }[pose];
    const timer = setTimeout(() => setPose(pose === 'idle' ? 'blink' : 'idle'), wait);
    return () => clearTimeout(timer);
  }, [pose, still]);

  return (
    <button type="button" className={`me is-${pose}`} onClick={() => setPose('laugh')} aria-label="Say hello to Karuna">
      {POSES.map((name) => (
        <img key={name} className={`me__${name}`} src={`/art/me-${name}.webp`} srcSet={`/art/me-${name}-800.webp 800w, /art/me-${name}-1300.webp 1300w, /art/me-${name}.webp 2400w`} sizes="(max-aspect-ratio: 9/10) 84vw, 42vw" alt="" width="2400" height="2160" decoding="sync" />
      ))}
    </button>
  );
}
