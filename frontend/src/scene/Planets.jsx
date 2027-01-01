/* eslint-disable react-hooks/immutability -- three.js scenes and renderers are changed in place by design */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FIELDS } from './fields';
import { planetTextures, ringTexture } from './textures';

const { damp, smoothstep, lerp } = THREE.MathUtils;
const CAMERA = { z: 20, fov: 28 };
/** World units that fit the height of the screen at z = 0, where the character stands. */
const SCREEN = 2 * CAMERA.z * Math.tan((CAMERA.fov / 2) * (Math.PI / 180));
const TILT = { inner: 0.34, outer: -0.17 };

function Light() {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
      room.dispose();
    };
  }, [gl, scene]);
  return <directionalLight position={[-8, 9, 11]} intensity={3.1} color="#fff6e8" />;
}

export function Planet({ id, detail = 72 }) {
  const textures = useMemo(() => planetTextures(id), [id]);
  const ring = useMemo(() => (id === 'ai' ? ringTexture() : null), [id]);
  const ringGeometry = useMemo(() => {
    // Remap UVs so the texture runs outward instead of across.
    const geometry = new THREE.RingGeometry(1.32, 2, 160, 1);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) {
      uv.setXY(i, (Math.hypot(position.getX(i), position.getY(i)) - 1.32) / 0.68, 0.5);
    }
    return geometry;
  }, []);
  useEffect(() => () => {
    textures.map.dispose();
    textures.bumpMap.dispose();
    ring?.dispose();
  }, [textures, ring]);

  const rough = id === 'dl';
  return (
    <>
      <mesh>
        <sphereGeometry args={[1, detail, detail]} />
        <meshPhysicalMaterial
          color={rough ? '#c4c1cf' : '#ffffff'}
          map={textures.map}
          bumpMap={textures.bumpMap}
          bumpScale={rough ? 5 : 1.6}
          roughness={rough ? 0.9 : 0.32}
          clearcoat={rough ? 0 : 0.8}
          clearcoatRoughness={0.16}
        />
      </mesh>
      {ring && (
        <mesh rotation-x={-Math.PI / 2} geometry={ringGeometry}>
          <meshStandardMaterial map={ring} side={THREE.DoubleSide} transparent alphaTest={0.3} roughness={0.5} />
        </mesh>
      )}
    </>
  );
}

function Stars({ node }) {
  const geometry = useMemo(() => {
    let seed = 11;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const points = Float32Array.from({ length: 420 * 3 }, (_, i) => (random() - 0.5) * [64, 34, 8][i % 3]);
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3));
  }, []);
  return (
    <points ref={node} geometry={geometry} position-z={-20}>
      <pointsMaterial size={2.4} sizeAttenuation={false} color="#ffffff" transparent opacity={0.8} />
    </points>
  );
}

/** Invisible, but hides whatever passes behind it. The character is an ordinary image under
 *  the canvas, and this cut-out of her lets planets travel behind her and in front of her. */
function Cutout({ node }) {
  const [map, setMap] = useState(null);
  useEffect(() => {
    const loaded = new THREE.TextureLoader().load('/art/karuna-core.webp', setMap);
    return () => loaded.dispose();
  }, []);
  return (
    <mesh ref={node} visible={Boolean(map)} renderOrder={-1}>
      <planeGeometry />
      {map && <meshBasicMaterial map={map} alphaTest={0.5} colorWrite={false} />}
    </mesh>
  );
}

/** Places everything for a scroll position: 0 is the opening, 1 to 4 are the fields. */
function Director({ progress, pointer, paint, parts }) {
  const { size } = useThree();
  const state = useRef({ s: progress.current, time: 0, x: 0, y: 0 });
  const v = useMemo(() => ({ orbit: new THREE.Vector3(), stop: new THREE.Vector3() }), []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const st = state.current;
    const before = st.s;
    st.s = damp(st.s, progress.current, 7, delta);
    st.time += delta;
    st.x = damp(st.x, pointer.current.x, 4, delta);
    st.y = damp(st.y, pointer.current.y, 4, delta);
    const { s, time } = st;
    const width = SCREEN * (size.width / size.height);
    const portrait = size.width / size.height < 0.9;
    const away = smoothstep(s, 0, 0.75);

    // The page elements move from the same number, so the two layers never drift apart.
    const figure = paint(s, st.x, st.y);
    const h = (figure.height / size.height) * SCREEN;
    const { cutout, moon, stars, orbits, planets } = parts.current;
    cutout.scale.set(h * (600 / 540), h, 1);
    cutout.position.set((figure.x / size.height) * SCREEN, SCREEN / 2 - (figure.top / size.height) * SCREEN - h / 2, 0);

    const moonSize = portrait ? 5.4 : 9.5;
    const horizon = -SCREEN / 2 + SCREEN * (portrait ? 0.36 : 0.17);
    moon.scale.setScalar(moonSize);
    moon.position.set(st.x * 0.15, horizon - moonSize - away * SCREEN * 0.9, 0);
    moon.rotation.set(0.5 + s * 0.5, time * 0.012 + st.x * 0.05, 0.2);
    moon.visible = s < 1;

    stars.position.x = -st.x * 0.8;
    stars.position.y = s * 2.5;
    stars.material.opacity = 0.85 * Math.max(1 - Math.abs(s) * 0.9, 1 - Math.abs(s - 3) * 1.6, 0);

    const base = Math.min(h * 0.6, width * 0.4);
    const centre = cutout.position.y - h * 0.02;
    orbits.forEach((orbit, k) => {
      const r = base * (k ? 1.34 : 0.92) * (1 + away * 2.6);
      orbit.visible = s < 0.9;
      orbit.scale.setScalar(r);
      orbit.position.set(0, centre + away * 4, 0);
      orbit.rotation.set(Math.PI / 2 + 0.34, k ? TILT.outer : TILT.inner, 0);
    });

    planets.forEach((planet, i) => {
      const outer = i % 2;
      const r = base * (outer ? 1.34 : 0.92) * (1 + (i ? away * 2.6 : 0));
      const a = time * (outer ? 0.2 : 0.3) + [0.5, 2.5, 3.6, 5.6][i] + st.x * 0.12;
      v.orbit.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(orbits[outer].rotation);
      v.orbit.y += centre + (i ? away * 4 : 0);

      const local = s - (i + 1);
      const eased = Math.sign(local) * smoothstep(Math.abs(local), 0.1, 1);
      const big = portrait ? width * 0.36 : Math.min(SCREEN * (i === 0 ? 0.29 : 0.36), width * (i === 0 ? 0.17 : 0.205));
      v.stop.set(
        (portrait ? 0 : width * 0.27) + eased * -width * 0.16,
        (portrait ? SCREEN * 0.2 : 0) + eased * SCREEN * 1.25,
        0,
      );
      const small = base * [0.13, 0.17, 0.09, 0.115][i];
      const mix = i ? Number(s >= 1) : smoothstep(s, 0.05, 0.9);
      planet.position.lerpVectors(v.orbit, v.stop, mix);
      planet.scale.setScalar(lerp(small, big, mix));
      planet.rotation.x = lerp(0.32, 0.42 + eased * 0.9, mix) + st.y * 0.12;
      planet.rotation.z = -0.32;
      planet.children[0].rotation.y += delta * 0.25 + (s - before) * 2.4;
      planet.visible = i && s < 1 ? s < 0.7 : Math.abs(local) < 1 || s < 1;
    });
  });
  return null;
}

/** Lowers the resolution on devices that cannot keep up. */
function Governor() {
  const { setDpr } = useThree();
  const stats = useRef({ frames: 0, time: 0, level: 0 });
  useFrame((_, delta) => {
    const st = stats.current;
    if (delta > 0.5) return; // tab was in the background
    st.frames += 1;
    st.time += delta;
    if (st.frames < 60) return;
    const fps = st.frames / st.time;
    st.frames = 0;
    st.time = 0;
    if (fps > 34 || st.level > 1) return;
    st.level += 1;
    setDpr(st.level === 1 ? 1 : 0.75);
  });
  return null;
}

export default function Planets({ progress, pointer, paint, active, onPick, onReady }) {
  const parts = useRef({ orbits: [], planets: [] });
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: CAMERA.fov, near: 1, far: 80, position: [0, 0, CAMERA.z] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onReady(false); });
        onReady(true);
      }}
    >
      <Light />
      <Governor />
      <Cutout node={(n) => { parts.current.cutout = n; }} />
      <Stars node={(n) => { parts.current.stars = n; }} />
      <group ref={(n) => { parts.current.moon = n; }}><Planet id="dl" detail={128} /></group>
      {[0, 1].map((k) => (
        <mesh key={k} ref={(n) => { parts.current.orbits[k] = n; }}>
          <torusGeometry args={[1, 0.0035, 8, 200]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      {FIELDS.map((field, i) => (
        <group
          key={field.id}
          ref={(n) => { parts.current.planets[i] = n; }}
          onClick={(e) => { e.stopPropagation(); onPick(i); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = ''; }}
        >
          <group><Planet id={field.id} /></group>
        </group>
      ))}
      <Director progress={progress} pointer={pointer} paint={paint} parts={parts} />
    </Canvas>
  );
}
