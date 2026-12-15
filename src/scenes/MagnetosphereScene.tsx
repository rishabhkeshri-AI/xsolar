import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import { useStore } from '../store';
import { sim } from '../lib/sim';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere } from '../three/Body';
import { Starfield } from '../three/Environment';
import { AURORA_VERT, AURORA_FRAG } from '../shaders';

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
  return (
    <group>
      {lines.map((pts, i) => <Line key={i} points={pts} color={storm ? '#ff9f6b' : '#5fd3ff'} lineWidth={1} transparent opacity={0.5} />)}
    </group>
  );
}

const N = 2600;
function SolarWind({ storm }: { storm: boolean }) {
  const geo = useRef<THREE.BufferGeometry>(null!);
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3); const speed = new Float32Array(N); const cusp = new Uint8Array(N);
    for (let i = 0; i < N; i++) { respawn(i, pos, speed, cusp, true); }
    return { pos, col, speed, cusp };
  }, []);
  function respawn(i: number, pos: Float32Array, speed: Float32Array, cusp: Uint8Array, init = false) {
    const a = Math.random() * Math.PI * 2; const rr = Math.sqrt(Math.random()) * 42;
    pos[i * 3] = init ? 70 - Math.random() * 130 : 70 + Math.random() * 20; pos[i * 3 + 1] = Math.sin(a) * rr; pos[i * 3 + 2] = Math.cos(a) * rr;
    speed[i] = 14 + Math.random() * 6; cusp[i] = Math.random() < 0.07 ? 1 : 0;
    if (cusp[i]) { pos[i * 3 + 1] = (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random() * 6); const rz = (Math.random() - 0.5) * 8; pos[i * 3 + 2] = rz; }
  }
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05); const { pos, col, speed, cusp } = data;
    const nose = (storm ? 7.5 : 10.5) * RE; const mult = storm ? 2.4 : 1; const bsNose = nose * 1.33;
    for (let i = 0; i < N; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const v = speed[i] * mult;
      const rho = Math.hypot(y, z); const xmp = nose - (rho * rho) / (14 * RE); const xbs = bsNose - (rho * rho) / (20 * RE);
      let r = 1, g = 0.93, b = 0.75;
      if (cusp[i] && x < nose + 6 && rho < 7 * RE) {
        const ty = Math.sign(y || 1) * RE * 0.95, tx = RE * 0.35; const dx = tx - x, dy = ty - y, dz = -z; const len = Math.hypot(dx, dy, dz);
        x += (dx / len) * v * d * 0.75; y += (dy / len) * v * d * 0.75; z += (dz / len) * v * d * 0.75;
        r = 0.4; g = 1; b = 0.6;
        if (len < 0.5) respawn(i, pos, speed, cusp);
      } else if (x < xmp + 1.2 && rho < 18 * RE) {
        const push = v * d * 1.1; const nr = Math.max(rho, 0.01);
        y += (y / nr) * push + (Math.random() - 0.5) * 0.1; z += (z / nr) * push + (Math.random() - 0.5) * 0.1; x -= v * d * 0.3;
        r = 1; g = 0.7; b = 0.45;
      } else {
        x -= v * d; if (x < xbs && rho < 24 * RE) { y += (Math.random() - 0.5) * 0.25; z += (Math.random() - 0.5) * 0.25; r = 1; g = 0.82; b = 0.6; }
      }
      if (x < -75 || rho > 55) { respawn(i, pos, speed, cusp); } else { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
      col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    }
    geo.current.attributes.position.needsUpdate = true; geo.current.attributes.color.needsUpdate = true;
  });
  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={storm ? 0.42 : 0.3} vertexColors transparent opacity={0.85} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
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
