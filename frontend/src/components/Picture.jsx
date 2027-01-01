import { useState } from 'react';

const TONES = ['cobalt', 'vermilion', 'leaf', 'ink'];

/** An image, or a small planet scene when there is no image or it fails to load. */
export default function Picture({ src, title, alt = '', eager = false, className = '', ...rest }) {
  const [broken, setBroken] = useState(null);
  if (!src || broken === src) {
    // The title picks the colour and position, so each cover stays the same between visits.
    const seed = [...title].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
    return (
      <div className={`picture ${className}`} aria-hidden="true" {...rest}>
        <div className={`planet-cover tone-${TONES[seed % TONES.length]}`} style={{ '--x': `${34 + (seed % 5) * 8}%`, '--turn': `${-24 + (seed % 7) * 7}deg` }}>
          <i /><b />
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
