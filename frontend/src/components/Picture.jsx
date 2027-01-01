import { useState } from 'react';

const PLANETS = [['ai', 'sun'], ['ml', 'blue'], ['dl', 'ink'], ['software', 'pink']];

/** An image, or a planet when there is no image or it fails to load. */
export default function Picture({ src, title, alt = '', eager = false, className = '', ...rest }) {
  const [broken, setBroken] = useState(null);
  if (!src || broken === src) {
    // The title picks the colour and position, so each cover stays the same between visits.
    const seed = [...title].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
    const [planet, tone] = PLANETS[seed % PLANETS.length];
    return (
      <div className={`picture ${className}`} aria-hidden="true" {...rest}>
        <div className={`planet-cover tone-${tone}`} style={{ '--x': `${40 + (seed % 5) * 5}%`, '--turn': `${-24 + (seed % 7) * 7}deg` }}>
          <img src={`/art/planet-${planet}.webp`} alt="" loading="lazy" />
        </div>
      </div>
    );
  }
  return (
    <div className={`picture ${className}`} {...rest}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(src)} />
    </div>
  );
}
