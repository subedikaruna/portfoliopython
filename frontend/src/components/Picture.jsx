import { useState } from 'react';

const COVERS = [['rocket', 'sun'], ['star', 'blue'], ['rocket', 'blue'], ['star', 'sun']];

/** An image, then the spare one, then a felt toy: whichever is there and loads. */
export default function Picture({ src: main, spare, title, alt = '', eager = false, className = '', ...rest }) {
  const [broken, setBroken] = useState([]);
  const src = [main, spare].find((url) => url && !broken.includes(url));
  if (!src) {
    // The title picks the colour and position, so each cover stays the same between visits.
    const seed = [...title].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
    const [toy, tone] = COVERS[seed % COVERS.length];
    return (
      <div className={`picture ${className}`} aria-hidden="true" {...rest}>
        <div className={`toy-cover tone-${tone}`} style={{ '--turn': `${-15 + (seed % 7) * 5}deg` }}>
          <img src={`/art/toy-${toy}.webp`} alt="" loading="lazy" />
        </div>
      </div>
    );
  }
  return (
    <div className={`picture ${className}`} {...rest}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken((list) => [...list, src])} />
    </div>
  );
}
