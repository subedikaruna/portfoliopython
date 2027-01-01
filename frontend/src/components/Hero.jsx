import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useMedia';
import { GithubMark, LinkedinMark, YoutubeMark } from './BrandMarks';
import { Loop, Toys } from './HeroParts';
import Me from './Me';
import PhoneCard from './PhoneCard';

/** The page builds up once per page load, and never when arriving part-way down the page. */
let played = false;
const startsAtTop = () => !window.location.hash && window.scrollY < 40;

const LINES = ['Hi, I’m Karuna', 'I teach machines to see'];

function Line({ index }) {
  return (
    <span className="hero__letters">
      {LINES[index].split(' ').map((word, w, words) => {
        const before = words.slice(0, w).join(' ').length + (w ? 1 : 0);
        return (
          <span key={word} className="hero__word">
            {[...word].map((letter, i) => <span key={i} style={{ '--i': (index ? LINES[0].length : 0) + before + i }}>{letter}</span>)}
          </span>
        );
      })}
    </span>
  );
}

/** The headline rises letter by letter while the phone, the toys and Karuna arrive. */
export default function Hero({ profile }) {
  const reduced = useReducedMotion();
  const [building, setBuilding] = useState(() => !(played || reduced || !startsAtTop()));
  const node = useRef(null);

  useEffect(() => {
    played = true;
    const timer = setTimeout(() => setBuilding(false), 2800);
    return () => clearTimeout(timer);
  }, []);

  // The toys drift a little against the pointer.
  useEffect(() => {
    if (reduced) return undefined;
    const move = (e) => {
      node.current.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      node.current.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduced]);

  return (
    <section className={`hero${building ? ' hero--build' : ''}`} ref={node} aria-labelledby="hero-title">
      <Loop />

      <h1 id="hero-title" className="hero__title">
        <span className="sr-only">{LINES.join('. ')}</span>
        <span aria-hidden="true" className="hero__line"><Line index={0} /></span>
        <span aria-hidden="true" className="hero__line"><Line index={1} /></span>
      </h1>

      <div className="hero__side">
        <p>{profile?.tagline || 'Computer science graduate working in AI, machine learning and software'}</p>
        <div>
          <a href={profile?.github_url || 'https://github.com/subedikaruna'} target="_blank" rel="noreferrer me" aria-label="GitHub"><GithubMark /></a>
          <a href={profile?.linkedin_url || 'https://www.linkedin.com/in/karuna-subedi-63471b239/'} target="_blank" rel="noreferrer me" aria-label="LinkedIn"><LinkedinMark /></a>
          <a href="https://www.youtube.com/@techwithkaruna" target="_blank" rel="noreferrer me" aria-label="YouTube"><YoutubeMark /></a>
        </div>
      </div>

      <PhoneCard />
      <Toys />
      <div className="hero__corner"><Me still={reduced} /></div>
    </section>
  );
}
