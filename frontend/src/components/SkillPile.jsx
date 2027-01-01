import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useMedia';
import { splitTags } from '../text';

const TONES = ['blue', 'tomato', 'ink', 'pink', 'paper'];

/** Drops the tags into a heap that can be thrown around. Returns the clean-up. */
async function pile(box, chips, isCancelled) {
  const { default: Matter } = await import('matter-js');
  if (isCancelled()) return () => {};
  const { Engine, Bodies, Body, Composite, Constraint } = Matter;
  box.classList.add('is-loose'); // first, because it sets the height of the box
  const engine = Engine.create({ gravity: { y: 1.1 }, enableSleeping: true });
  const width = box.clientWidth;
  const height = box.clientHeight;
  const wall = { isStatic: true, friction: 0.6 };
  Composite.add(engine.world, [
    Bodies.rectangle(width / 2, height + 100, width * 3, 200, wall),
    Bodies.rectangle(-100, height / 2 - 2000, 200, height + 5000, wall),
    Bodies.rectangle(width + 100, height / 2 - 2000, 200, height + 5000, wall),
  ]);
  const bodies = chips.map((chip, i) => {
    const w = chip.offsetWidth;
    const h = chip.offsetHeight;
    const x = w / 2 + 10 + ((i * 0.618) % 1) * Math.max(0, width - w - 20);
    return Bodies.rectangle(x, -80 - i * 75, w, h, {
      chamfer: { radius: h / 2 - 1 }, restitution: 0.35, friction: 0.4, density: 0.002, angle: ((i % 5) - 2) * 0.22,
    });
  });
  Composite.add(engine.world, bodies);

  let held = null;
  const local = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e) => {
    const i = chips.indexOf(e.target.closest('.chip'));
    if (i < 0) return;
    const body = bodies[i];
    Matter.Sleeping.set(body, false);
    if (e.pointerType !== 'mouse') {
      // A finger has to stay free to scroll, so a tap flicks the tag instead.
      Body.setVelocity(body, { x: (i % 2 ? 1 : -1) * 5, y: -17 });
      Body.setAngularVelocity(body, 0.14);
      return;
    }
    e.preventDefault();
    const at = local(e);
    held = Constraint.create({
      pointA: at, bodyB: body, pointB: { x: at.x - body.position.x, y: at.y - body.position.y }, length: 0, stiffness: 0.12, damping: 0.1,
    });
    Composite.add(engine.world, held);
    box.classList.add('is-holding');
  };
  const move = (e) => { if (held) { held.pointA = local(e); Matter.Sleeping.set(held.bodyB, false); } };
  const up = () => {
    if (!held) return;
    Composite.remove(engine.world, held);
    held = null;
    bodies.forEach((b) => Matter.Sleeping.set(b, false));
    box.classList.remove('is-holding');
  };
  box.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);

  let frame = 0;
  const tick = () => {
    Engine.update(engine, 1000 / 60);
    bodies.forEach((body, i) => {
      chips[i].style.transform = `translate(${body.position.x - chips[i].offsetWidth / 2}px, ${body.position.y - chips[i].offsetHeight / 2}px) rotate(${body.angle}rad)`;
    });
    frame = requestAnimationFrame(tick);
  };
  tick();
  return () => {
    cancelAnimationFrame(frame);
    box.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    box.classList.remove('is-loose', 'is-holding');
    chips.forEach((chip) => { chip.style.transform = ''; });
    Engine.clear(engine);
  };
}

export default function SkillPile({ groups }) {
  const reduced = useReducedMotion();
  const box = useRef(null);
  const [width, setWidth] = useState(0);

  // Start again when the width changes, as on turning a phone.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !width) return undefined;
    let cancelled = false;
    let stop = () => {};
    const node = box.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      pile(node, [...node.querySelectorAll('.chip')], () => cancelled).then((end) => { if (cancelled) end(); else stop = end; });
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => { cancelled = true; observer.disconnect(); stop(); };
  }, [reduced, width, groups]);

  return (
    <dl className="pile" ref={box}>
      {groups.map((group, i) => (
        <div key={group.id}>
          <dt className="sr-only">{group.name}</dt>
          {splitTags(group.items).map((item) => <dd key={item} className={`chip chip--${TONES[i % TONES.length]}`}>{item}</dd>)}
        </div>
      ))}
    </dl>
  );
}

export function SkillKey({ groups }) {
  return (
    <ul className="pile-key" aria-hidden="true">
      {groups.map((group, i) => <li key={group.id}><i className={`chip--${TONES[i % TONES.length]}`} />{group.name}</li>)}
    </ul>
  );
}
