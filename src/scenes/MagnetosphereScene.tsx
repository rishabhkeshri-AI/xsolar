import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import { useStore } from '../store';
import { sim } from '../lib/sim';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere } from '../three/Body';
import { Starfield } from '../three/Environment';
import { AURORA_VERT, AURORA_FRAG, WIND_VERT, WIND_FRAG } from '../shaders';

const RE = 2; const DEG = Math.PI / 180;
const SUN_POS = new THREE.Vector3(700, 0, 0);

function deform(p: THREE.Vector3, nose: number, storm: boolean) {
  const r = p.length();
  if (p.x > 0) {
    const f = 1 / (1 + Math.pow(r / nose, 3.2) * 1.1);
    p.x *= f; p.y *= 1 - 0.1 * (1 - f); p.z *= 1 - 0.1 * (1 - f);
  } else {
    const k = 1 + 0.22 * Math.min(r, 28) * (storm ? 1.25 : 1);
    p.x *= k; p.y *= 1 / (1 + 0.012 * Math.min(r, 28)); p.z *= 1 / (1 + 0.012 * Math.min(r, 28));
  }
  return p;
}

function FieldLines({ storm }: { storm: boolean }) {
  const lines = useMemo(() => {
    const nose = storm ? 7.5 : 10.5; const out: THREE.Vector3[][] = [];
    const shells = [2.2, 3.2, 4.5, 6.5, 9, 12.5, 17];
    for (const L of shells) {
      const lamMax = Math.acos(Math.sqrt(1 / L));
      for (let a = 0; a < 12; a++) {
        const psi = (a / 12) * Math.PI * 2 + (L % 2) * 0.13; const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 72; i++) {
          const lam = -lamMax + (i / 72) * 2 * lamMax; const r = L * Math.cos(lam) ** 2;
          const p = new THREE.Vector3(r * Math.cos(lam) * Math.cos(psi), r * Math.sin(lam), -r * Math.cos(lam) * Math.sin(psi));
          deform(p, nose, storm); pts.push(p.multiplyScalar(RE));
        }
        out.push(pts);
      }
    }
    return out;
  }, [storm]);
  // Energy pulses travel along each field line via an animated dash offset,
  // so the magnetic field reads as a living, flowing structure.
  const refs = useRef<(THREE.Object3D | null)[]>([]);
  useFrame(() => {
    const off = -sim.elapsed * 2.2;
    const arr = refs.current;
    for (let i = 0; i < arr.length; i++) {
      const m = (arr[i] as unknown as { material?: { dashOffset: number } } | null)?.material;
      if (m) m.dashOffset = off;
    }
  });
  return (
    <group>
      {lines.map((pts, i) => (
        <Line
          key={i}
          ref={(el) => { refs.current[i] = el as unknown as THREE.Object3D | null; }}
          points={pts}
          color={storm ? '#ff9f6b' : '#5fd3ff'}
          lineWidth={1}
          transparent
          opacity={0.55}
          dashed
          dashSize={4.5}
          gapSize={0.9}
        />
      ))}
    </group>
  );
}

const WIND_COUNT = 8000;
const CUSP_SHARE = 0.09;

function SolarWind({ storm }: { storm: boolean }) {
  const dpr = useThree(s => s.viewport.dpr);

  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: WIND_VERT,
    fragmentShader: WIND_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uStorm: { value: storm ? 1 : 0 },
      uSizeScale: { value: 1 },
      uOpacity: { value: 0.9 },
    },
  }), []);

  const geom = useMemo(() => {
    const n = WIND_COUNT;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const speed = new Float32Array(n);
    const size = new Float32Array(n);
    const type = new Float32Array(n);
    // deterministic layout: the stream is identical on every mount, so the
    // first frame already looks exactly like the steady state
    let s = 0x2f6e2b1;
    const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < n; i++) {
      const cusp = rand() < CUSP_SHARE;
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * 32;
      pos[i * 3] = rand() * 170 - 85;
      pos[i * 3 + 1] = Math.sin(a) * rr * 0.78;
      pos[i * 3 + 2] = Math.cos(a) * rr;
      seed[i] = rand();
      speed[i] = 0.75 + rand() * 0.6;
      size[i] = 0.28 + rand() * 0.42;
      type[i] = cusp ? 1 : 0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aType', new THREE.BufferAttribute(type, 1));
    return g;
  }, []);

  useEffect(() => () => { geom.dispose(); mat.dispose(); }, [geom, mat]);

  useFrame((_, dt) => {
    const u = mat.uniforms;
    u.uTime.value = sim.elapsed;
    const target = storm ? 1 : 0;
    u.uStorm.value += (target - u.uStorm.value) * Math.min(1, dt * 2.2);
    u.uSizeScale.value = dpr;
  });

  return <points geometry={geom} material={mat} frustumCulled={false} renderOrder={1} />;
}

function Boundary({ nose, k, color, opacity, tail }: { nose: number; k: number; color: string; opacity: number; tail: boolean }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) { const rho = (i / 40) * 18 * RE; pts.push(new THREE.Vector2(rho, nose - (rho * rho) / (k * RE))); }
    if (tail) { const last = pts[pts.length - 1]; for (let i = 1; i <= 12; i++) pts.push(new THREE.Vector2(last.x + i * 0.35 * RE, last.y - i * 5.2 * RE)); }
    return new THREE.LatheGeometry(pts, 64);
  }, [nose, k, tail]);
  return (
    <group rotation-z={-Math.PI / 2}>
      <mesh geometry={geo} renderOrder={2}><meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh geometry={geo} renderOrder={2}><meshBasicMaterial color={color} wireframe transparent opacity={opacity * 0.6} depthWrite={false} /></mesh>
    </group>
  );
}

function Aurora({ storm, south }: { storm: boolean; south: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: AURORA_VERT, fragmentShader: AURORA_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 } } }), []);
  useFrame(() => { mat.uniforms.uTime.value = sim.elapsed + (south ? 40 : 0); mat.uniforms.uIntensity.value = storm ? 1.9 : 0.95; });
  const lat = storm ? 60 : 67; const rad = RE * Math.cos(lat * DEG) * 1.01; const y = RE * Math.sin(lat * DEG);
  return (
    <mesh material={mat} position={[0, south ? -y : y, 0]} rotation-x={south ? Math.PI : 0} renderOrder={4}>
      <cylinderGeometry args={[rad * 1.25, rad, RE * 0.28, 96, 1, true]} />
    </mesh>
  );
}

function Tag({ p, text, sub, color = '#cbd5e1' }: { p: [number, number, number]; text: string; sub?: string; color?: string }) {
  return (
    <Html position={p} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className="text-center whitespace-nowrap drop-shadow-[0_1px_3px_#000]"><div className="font-mono text-[10px] uppercase tracking-widest" style={{ color }}>{text}</div>{sub && <div className="text-[10px] text-white/55">{sub}</div>}</div>
    </Html>
  );
}

export function MagnetosphereScene() {
  const storm = useStore(s => s.storm); const showFieldLines = useStore(s => s.showFieldLines); const showBelts = useStore(s => s.showBelts2); const showBoundaries = useStore(s => s.showBoundaries);
  const spin = useRef<THREE.Mesh>(null!);
  const camera = useThree(s => s.camera);
  useEffect(() => { camera.position.set(34, 22, 52); camera.lookAt(-6, 0, 0); }, [camera]);
  useFrame(() => { if (spin.current) spin.current.rotation.y = sim.elapsed * 0.05; });
  const nose = storm ? 7.5 : 10.5;
  return (
    <>
      <Starfield />
      <ambientLight intensity={0.05} />
      <Sun radius={14} position={SUN_POS.toArray()} intensity={2.4} light={false} />
      <group rotation-z={-11 * DEG}>
        {showFieldLines && <FieldLines storm={storm} />}
        {showBelts && (
          <group rotation-x={Math.PI / 2}>
            <mesh><torusGeometry args={[RE * 1.7, RE * 0.45, 16, 64]} /><meshBasicMaterial color="#ff6b6b" transparent opacity={0.13} depthWrite={false} /></mesh>
            <mesh><torusGeometry args={[RE * 4.6, RE * 1.3, 16, 72]} /><meshBasicMaterial color="#c084fc" transparent opacity={0.09} depthWrite={false} /></mesh>
          </group>
        )}
        <Aurora storm={storm} south={false} />
        <Aurora storm={storm} south={true} />
        <Line points={[[0, -RE * 1.6, 0], [0, RE * 1.6, 0]]} color="#f472b6" lineWidth={1.2} transparent opacity={0.7} dashed dashSize={0.3} gapSize={0.2} />
      </group>
      <group rotation-z={-23.44 * DEG}>
        <BodyMesh meshRef={spin} radius={RE} texture="earthDay" nightTexture="earthNight" specular={1} roughMix={0.5} segments={96} sunPos={SUN_POS} sunRadius={14} />
        <Clouds radius={RE} sunPos={SUN_POS} sunRadius={14} speed={0} />
      </group>
      <Atmosphere radius={RE} color="#5ab0ff" intensity={1.1} scale={1.08} sunPos={SUN_POS} />
      <SolarWind storm={storm} />
      {showBoundaries && <Boundary nose={nose * 1.33 * RE} k={20} color="#ff9f43" opacity={0.05} tail={false} />}
      {showBoundaries && <Boundary nose={nose * RE} k={14} color="#38bdf8" opacity={0.07} tail={true} />}
      <Tag p={[nose * 1.33 * RE + 2, 16, 0]} text="Bow shock" sub="solar wind slows from supersonic" color="#fdba74" />
      <Tag p={[nose * RE + 1, 9, 0]} text="Magnetopause" sub={`≈ ${nose} Earth radii from Earth`} color="#7dd3fc" />
      <Tag p={[-48, 14, 0]} text="Magnetotail" sub="stretched by the wind for millions of km" color="#7dd3fc" />
      <Tag p={[52, -14, 0]} text="Solar wind" sub={storm ? 'CME: ≈ 1,500 km/s' : '≈ 400 km/s protons & electrons'} color="#fde68a" />
      {showBelts && <Tag p={[0, -3.2, 10]} text="Van Allen belts" sub="trapped high-energy particles" color="#f0abfc" />}
      <Tag p={[0, 4.2, 0]} text="Aurora oval" sub={storm ? 'expands toward the equator' : 'particles rain in along cusps'} color="#86efac" />
      <Tag p={[0, -RE * 1.9, 0]} text="Magnetic axis" sub="tilted 11° from spin axis" color="#f9a8d4" />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={RE * 1.4} maxDistance={400} target={[-6, 0, 0]} />
    </>
  );
}
