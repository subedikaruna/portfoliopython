/* eslint-disable react-hooks/immutability -- three.js scenes and renderers are changed in place by design */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FIELDS } from './fields';
import { planetTextures, ringTexture } from './textures';

const PLANET_HEIGHT = 2.3;
const COLUMN = { inner: 1.0, step: 0.24 };
const { damp, smoothstep, lerp } = THREE.MathUtils;

const makeBrass = () => new THREE.MeshStandardMaterial({ color: '#B98A3A', metalness: 1, roughness: 0.26 });
const makeLacquer = () => new THREE.MeshPhysicalMaterial({
  color: '#1B1A26', metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12,
});

function StudioLight({ night }) {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
      room.dispose();
    };
  }, [gl, scene]);
  useLayoutEffect(() => {
    scene.environmentIntensity = night ? 0.28 : 0.75;
  }, [scene, night]);

  return (
    <>
      <directionalLight
        castShadow
        position={[-7, 12, 6]}
        intensity={night ? 0.7 : 2.6}
        color={night ? '#A9B7FF' : '#FFF3DC'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-far={32}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
      />
      <pointLight position={[0, 3.4, 0]} intensity={night ? 60 : 10} distance={18} decay={1.8} color="#FFC766" />
    </>
  );
}

function gearGeometry(radius, teeth) {
  const shape = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i += 1) {
    const r = i % 4 < 2 ? radius : radius - 0.085;
    const a = (i / steps) * Math.PI * 2;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.absarc(Math.cos(a) * radius * 0.58, Math.sin(a) * radius * 0.58, radius * 0.2, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10,
  });
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function Base({ brass, lacquer, gears }) {
  const profile = useMemo(() => [
    [0, 0], [2.05, 0], [2.1, 0.07], [2.05, 0.14], [1.72, 0.2], [1.6, 0.32], [1.55, 0.44], [0.9, 0.52],
    [0.36, 0.62], [0.24, 0.8], [0, 0.8],
  ].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const geometries = useMemo(() => [gearGeometry(0.95, 34), gearGeometry(0.66, 24), gearGeometry(0.46, 18)], []);
  const ticks = useRef(null);

  // An engraved scale on the floor, marking the outermost orbit like a clock face.
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 120; i += 1) {
      const a = (i / 120) * Math.PI * 2;
      const long = i % 10 === 0;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      m.compose(new THREE.Vector3(Math.cos(a) * 7.35, 0.012, Math.sin(a) * 7.35), q, new THREE.Vector3(long ? 0.42 : 0.18, 0.02, long ? 0.045 : 0.022));
      ticks.current.setMatrixAt(i, m);
    }
    ticks.current.instanceMatrix.needsUpdate = true;
    ticks.current.computeBoundingSphere();
  }, []);

  return (
    <group>
      <mesh castShadow receiveShadow material={lacquer}>
        <latheGeometry args={[profile, 72]} />
      </mesh>
      {[[2.08, 0.07, 0.03], [1.6, 0.34, 0.025]].map(([r, y, t]) => (
        <mesh key={r} position-y={y} rotation-x={Math.PI / 2} material={brass}>
          <torusGeometry args={[r, t, 12, 96]} />
        </mesh>
      ))}
      <mesh castShadow position-y={1.5} material={brass}>
        <cylinderGeometry args={[0.1, 0.13, 1.7, 24]} />
      </mesh>
      {geometries.map((geometry, i) => (
        <mesh
          key={geometry.uuid}
          ref={(mesh) => { gears.current[i] = mesh; }}
          castShadow
          receiveShadow
          position-y={0.84 + i * 0.17}
          geometry={geometry}
          material={i === 1 ? lacquer : brass}
        />
      ))}
      <mesh position-y={0.012} rotation-x={Math.PI / 2} material={brass}>
        <torusGeometry args={[7.0, 0.02, 6, 180]} />
      </mesh>
      <instancedMesh ref={ticks} args={[undefined, undefined, 120]} material={brass}>
        <boxGeometry />
      </instancedMesh>
    </group>
  );
}

function Sun({ night, brass }) {
  return (
    <group position-y={2.95}>
      <mesh castShadow>
        <sphereGeometry args={[0.78, 64, 48]} />
        <meshPhysicalMaterial
          color={night ? '#FFF1CF' : '#D99A2B'}
          emissive="#FFB52E"
          emissiveIntensity={night ? 1.5 : 0.04}
          metalness={night ? 0 : 1}
          roughness={night ? 0.3 : 0.16}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
      <mesh position-y={-0.74} material={brass} castShadow>
        <cylinderGeometry args={[0.3, 0.14, 0.2, 32]} />
      </mesh>
    </group>
  );
}

function Planet({ field, index, brass, lacquer, register, onPick }) {
  const [hovered, setHovered] = useState(false);
  const sphere = useRef(null);
  const textures = useMemo(() => planetTextures(field.id), [field.id]);
  const ring = useMemo(() => (field.id === 'ai' ? ringTexture() : null), [field.id]);
  const armHeight = COLUMN.inner + 0.5 + index * COLUMN.step;
  const ringGeometry = useMemo(() => {
    // Remap UVs so the texture runs outward instead of across.
    const geometry = new THREE.RingGeometry(field.radius * 1.35, field.radius * 2.05, 128, 1);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) {
      const r = Math.hypot(position.getX(i), position.getY(i));
      uv.setXY(i, (r - field.radius * 1.35) / (field.radius * 0.7), 0.5);
    }
    return geometry;
  }, [field.radius]);

  useEffect(() => () => {
    textures.map.dispose();
    textures.bumpMap.dispose();
    ring?.dispose();
  }, [textures, ring]);

  useEffect(() => {
    if (!hovered) return undefined;
    document.body.style.cursor = 'pointer';
    return () => { document.body.style.cursor = ''; };
  }, [hovered]);

  useFrame((_, delta) => {
    sphere.current.rotation.y += Math.min(delta, 0.1) * 0.22;
    const s = damp(sphere.current.scale.x, hovered ? 1.09 : 1, 8, delta);
    sphere.current.scale.setScalar(s);
  });

  const postTop = PLANET_HEIGHT - field.radius;
  return (
    <group ref={(node) => register(index, node)}>
      <mesh castShadow position={[field.orbit / 2, armHeight, 0]} rotation-z={Math.PI / 2} material={brass}>
        <cylinderGeometry args={[0.032, 0.045, field.orbit, 14]} />
      </mesh>
      <mesh castShadow position={[0, armHeight, 0]} material={lacquer}>
        <cylinderGeometry args={[0.2, 0.2, 0.15, 32]} />
      </mesh>
      <mesh castShadow position={[-0.5, armHeight, 0]} material={brass}>
        <sphereGeometry args={[0.13, 24, 16]} />
      </mesh>
      <mesh castShadow position={[-0.25, armHeight, 0]} rotation-z={Math.PI / 2} material={brass}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 12]} />
      </mesh>
      <mesh castShadow position={[field.orbit, armHeight, 0]} material={brass}>
        <sphereGeometry args={[0.085, 20, 14]} />
      </mesh>
      <mesh castShadow position={[field.orbit, (armHeight + postTop) / 2, 0]} material={brass}>
        <cylinderGeometry args={[0.026, 0.026, Math.abs(postTop - armHeight) + 0.06, 12]} />
      </mesh>
      <group position={[field.orbit, PLANET_HEIGHT, 0]} rotation={[0.16, 0, -0.3]}>
        <mesh
          ref={sphere}
          castShadow
          receiveShadow
          onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
          onPointerOut={() => setHovered(false)}
          onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onPick(index); }}
        >
          <sphereGeometry args={[field.radius, 72, 48]} />
          <meshPhysicalMaterial
            map={textures.map}
            bumpMap={textures.bumpMap}
            bumpScale={field.id === 'dl' ? 3.5 : 1.2}
            roughness={field.id === 'dl' ? 0.85 : 0.34}
            clearcoat={field.id === 'dl' ? 0 : 0.7}
            clearcoatRoughness={0.18}
          />
        </mesh>
        {ring && (
          <mesh rotation-x={-Math.PI / 2 + 0.12} castShadow receiveShadow geometry={ringGeometry}>
            <meshStandardMaterial map={ring} side={THREE.DoubleSide} transparent alphaTest={0.3} roughness={0.5} metalness={0.25} />
          </mesh>
        )}
        {field.id === 'software' && [0, 2.1, 4.2].map((a) => (
          <mesh key={a} castShadow position={[Math.cos(a) * 1.02, Math.sin(a * 1.7) * 0.25, Math.sin(a) * 1.02]} material={brass}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Stars() {
  const geometry = useMemo(() => {
    const points = new Float32Array(900 * 3);
    let seed = 11;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 900; i += 1) {
      const a = random() * Math.PI * 2;
      const y = random() * 0.95;
      const r = Math.sqrt(1 - y * y) * 60;
      points.set([Math.cos(a) * r, y * 60 - 6, Math.sin(a) * r], i * 3);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3));
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial size={1.7} sizeAttenuation={false} color="#F4E9CF" transparent opacity={0.75} />
    </points>
  );
}

/** Turns the arms and flies the camera between planets as `progress` (0 to 4) changes. */
function Director({ progress, arms, gears, drag }) {
  const { size } = useThree();
  const state = useRef({ s: 0, time: 0, turn: 0, x: 0, y: 0 });
  const v = useMemo(() => ({
    a: { pos: new THREE.Vector3(), target: new THREE.Vector3() },
    b: { pos: new THREE.Vector3(), target: new THREE.Vector3() },
    out: new THREE.Vector3(),
    look: new THREE.Vector3(),
  }), []);

  useFrame(({ camera, pointer }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const st = state.current;
    const portrait = size.width / size.height < 0.9;
    st.s = damp(st.s, progress.current, 5, delta);
    st.time += delta * lerp(1, 0.3, Math.min(1, st.s));
    st.turn = damp(st.turn, drag.current, 6, delta);
    st.x = damp(st.x, pointer.x, 3, delta);
    st.y = damp(st.y, pointer.y, 3, delta);

    arms.current.forEach((arm, i) => {
      if (arm) arm.rotation.y = -(FIELDS[i].start + st.time * FIELDS[i].speed * 1.6 + st.turn);
    });
    gears.current.forEach((gear, i) => {
      if (gear) gear.rotation.y = (i % 2 ? 1 : -1) * (st.time * 0.12 + st.turn) * (1 + i * 0.4);
    });

    const shot = (k, out) => {
      if (k === 0) {
        out.pos.set(st.x * 1.1, portrait ? 11 : 7 + st.y * 0.6, portrait ? 26 : 17);
        out.target.set(0, 1.7, 0);
        return;
      }
      const field = FIELDS[k - 1];
      const a = field.start + st.time * field.speed * 1.6 + st.turn;
      out.target.set(Math.cos(a) * field.orbit, PLANET_HEIGHT, Math.sin(a) * field.orbit);
      // Seen from this side, the machinery falls behind the planet and clear of the text.
      const view = a - 1.0;
      const distance = field.radius * (portrait ? 7.5 : 5) + 0.6;
      v.out.set(Math.cos(view), 0.3 + st.y * 0.06, Math.sin(view)).multiplyScalar(distance);
      out.pos.copy(out.target).add(v.out);
    };

    const from = Math.min(FIELDS.length, Math.floor(st.s));
    const mix = smoothstep(st.s - from, 0.12, 0.88);
    shot(from, v.a);
    shot(Math.min(FIELDS.length, from + 1), v.b);
    camera.position.lerpVectors(v.a.pos, v.b.pos, mix);
    // Rise over the arms on the way between two planets.
    if (from > 0) camera.position.y += Math.sin(mix * Math.PI) * 1.8;
    v.look.lerpVectors(v.a.target, v.b.target, mix);
    camera.lookAt(v.look);

    // Shift the picture so the subject sits beside the text, not under it.
    const dx = portrait ? 0 : -size.width * 0.19;
    const dy = portrait ? size.height * lerp(-0.02, 0.17, Math.min(1, st.s)) : size.height * -0.02;
    camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);
  });
  return null;
}

/** Lowers the resolution, then drops shadows, on devices that cannot keep up. */
function Governor() {
  const { gl, setDpr } = useThree();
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
    if (fps > 30 || st.level > 1) return;
    st.level += 1;
    if (st.level === 1) setDpr(1);
    else {
      gl.shadowMap.autoUpdate = false;
      setDpr(0.75);
    }
  });
  return null;
}

export default function Orrery({ progress, drag, night, active, onPick, onReady }) {
  const arms = useRef([]);
  const gears = useRef([]);
  const materials = useMemo(() => ({ brass: makeBrass(), lacquer: makeLacquer() }), []);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 34, near: 0.1, far: 120, position: [0, 6.4, 15.5] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05;
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onReady(false); });
        onReady(true);
      }}
    >
      <StudioLight night={night} />
      <Director progress={progress} arms={arms} gears={gears} drag={drag} />
      <Governor />
      <Base {...materials} gears={gears} />
      <Sun night={night} brass={materials.brass} />
      {FIELDS.map((field, i) => (
        <Planet
          key={field.id}
          field={field}
          index={i}
          {...materials}
          register={(n, node) => { arms.current[n] = node; }}
          onPick={onPick}
        />
      ))}
      {night && <Stars />}
      {/* Catches shadows only, so the page colour shows through as the studio floor. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial opacity={night ? 0.5 : 0.3} color={night ? '#000000' : '#5A3200'} />
      </mesh>
    </Canvas>
  );
}
