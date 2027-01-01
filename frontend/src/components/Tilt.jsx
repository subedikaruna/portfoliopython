import { useRef } from 'react';

/** Leans towards the pointer in 3D. Children marked .lift float above the surface. */
export default function Tilt({ children, className = '', max = 7 }) {
  const node = useRef(null);
  const move = (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = node.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    const style = node.current.style;
    style.setProperty('--tilt-x', `${(0.5 - y) * max}deg`);
    style.setProperty('--tilt-y', `${(x - 0.5) * max}deg`);
    style.setProperty('--glare-x', `${x * 100}%`);
    style.setProperty('--glare-y', `${y * 100}%`);
  };
  const reset = () => {
    node.current.style.setProperty('--tilt-x', '0deg');
    node.current.style.setProperty('--tilt-y', '0deg');
  };
  return (
    <div className={`tilt ${className}`} ref={node} onPointerMove={move} onPointerLeave={reset}>
      <div className="tilt__body">{children}</div>
    </div>
  );
}
