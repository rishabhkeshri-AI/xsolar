import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useTex } from '../lib/textures';
import { sim } from '../lib/sim';
import { useStore } from '../store';
import { bodyRegistry } from '../lib/registry';
import { STAR_VERT, STAR_FRAG } from '../shaders';
import { scaleHelio } from '../lib/orbits';

export function SimClock() {
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1);
    sim.elapsed += d;
    if (!sim.paused) sim.days += d * sim.speed;
  }, -10);
  return null;
}

export function Starfield({ radius = 30000 }: { radius?: number }) {
  const map = useTex('stars');
  const { positions, sizes, colors } = useMemo(() => {
    const n = 2500; const positions = new Float32Array(n * 3); const sizes = new Float32Array(n); const colors = new Float32Array(n * 3);
    const rand = mulberry32(42);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1, th = rand() * Math.PI * 2; const r = radius * 0.9; const s = Math.sqrt(1 - u * u);
      positions[i * 3] = r * s * Math.cos(th); positions[i * 3 + 1] = r * u; positions[i * 3 + 2] = r * s * Math.sin(th);
      sizes[i] = 1.2 + Math.pow(rand(), 3) * 3.5;
      const t = rand(); const c = t < 0.15 ? [0.75, 0.82, 1] : t < 0.8 ? [1, 1, 0.98] : [1, 0.85, 0.7];
      colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2];
    }
    return { positions, sizes, colors };
  }, [radius]);
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  return (
    <group>
      <mesh rotation={[1.05, 0.4, 0]}>
        <sphereGeometry args={[radius, 48, 32]} />
        <meshBasicMaterial map={map} side={THREE.BackSide} color="#9aa3b8" fog={false} />
      </mesh>
      <points material={mat}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        </bufferGeometry>
      </points>
    </group>
  );
}

function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Belts() {
  const trueDistance = useStore(s => s.trueDistance);
  const inst = useRef<THREE.InstancedMesh>(null!);
  const N = 2200;
  const kuiper = useMemo(() => {
    const n = 3500; const arr = new Float32Array(n * 3); const rand = mulberry32(7); const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const r = 30 + rand() * 20; const a = rand() * Math.PI * 2; const y = (rand() - 0.5) * 0.2 * r;
      v.set(Math.cos(a) * r, y, Math.sin(a) * r); scaleHelio(v, trueDistance);
      arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z;
    }
    return arr;
  }, [trueDistance]);
  useEffect(() => {
    const rand = mulberry32(3); const m = new THREE.Matrix4(); const v = new THREE.Vector3(); const q = new THREE.Quaternion(); const s = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const r = 2.15 + rand() * 1.2 + (rand() < 0.1 ? rand() * 0.3 : 0); const a = rand() * Math.PI * 2; const y = (rand() - 0.5) * 0.12 * r;
      v.set(Math.cos(a) * r, y, Math.sin(a) * r); scaleHelio(v, trueDistance);
      q.setFromEuler(new THREE.Euler(rand() * 6, rand() * 6, rand() * 6));
      const sc = 0.06 + Math.pow(rand(), 4) * 0.35; s.set(sc, sc * (0.6 + rand() * 0.6), sc);
      m.compose(v, q, s); inst.current.setMatrixAt(i, m);
    }
    inst.current.instanceMatrix.needsUpdate = true;
  }, [trueDistance]);
  useFrame(() => { inst.current.rotation.y = (sim.days / (4.6 * 365.25)) * Math.PI * 2; });
  return (
    <group>
      <instancedMesh ref={inst} args={[undefined, undefined, N]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#8a8073" roughness={1} metalness={0.05} />
      </instancedMesh>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[kuiper, 3]} /></bufferGeometry>
        <pointsMaterial size={0.5} color="#8fb3d9" transparent opacity={0.55} sizeAttenuation depthWrite={false} />
      </points>
    </group>
  );
}

export function Effects() {
  const bloom = useStore(s => s.bloom);
  return (
    <EffectComposer enabled={bloom} multisampling={4}>
      <Bloom mipmapBlur intensity={1.25} luminanceThreshold={0.95} luminanceSmoothing={0.2} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

const _p = new THREE.Vector3(); const _d = new THREE.Vector3();
/** Follows the focused body and animates the camera toward it. */
export function CameraRig({ home }: { home: [number, number, number] }) {
  const focusId = useStore(s => s.focusId);
  const controls = useThree(s => s.controls) as OrbitControlsImpl | null;
  const camera = useThree(s => s.camera);
  const prev = useRef(new THREE.Vector3());
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number; target: THREE.Vector3 | null } | null>(null);
  const lastFocus = useRef<string | null | undefined>(undefined);
  const homeRef = useRef(home); homeRef.current = home;

  useEffect(() => {
    if (!controls) return;
    if (lastFocus.current === undefined) { lastFocus.current = focusId; if (!focusId) return; }
    lastFocus.current = focusId;
    const obj = focusId ? bodyRegistry.get(focusId) : null;
    if (obj) {
      obj.getWorldPosition(_p);
      const r = (obj.userData.radius as number) ?? 1;
      _d.copy(camera.position).sub(_p); if (_d.lengthSq() < 1e-6) _d.set(0.5, 0.35, 1); _d.normalize();
      const dist = r * 4.2 + 0.6;
      const to = _d.multiplyScalar(dist); to.y = Math.max(to.y, r * 0.9);
      anim.current = { from: camera.position.clone().sub(_p), to, t: 0, target: null };
      prev.current.copy(_p);
      controls.minDistance = r * 1.35;
    } else {
      anim.current = { from: camera.position.clone(), to: new THREE.Vector3(...homeRef.current), t: 0, target: new THREE.Vector3(0, 0, 0) };
      controls.minDistance = 1;
    }
  }, [focusId, controls, camera]);

  useFrame((_, dt) => {
    if (!controls) return;
    const obj = focusId ? bodyRegistry.get(focusId) : null;
    const a = anim.current;
    if (obj) {
      obj.getWorldPosition(_p);
      if (a) {
        a.t = Math.min(1, a.t + dt / 1.6); const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
        camera.position.copy(_p).add(_d.copy(a.from).lerp(a.to, k));
        if (a.t >= 1) anim.current = null;
      } else {
        camera.position.add(_d.copy(_p).sub(prev.current));
      }
      controls.target.copy(_p); prev.current.copy(_p);
    } else if (a && a.target) {
      a.t = Math.min(1, a.t + dt / 1.6); const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
      camera.position.copy(_d.copy(a.from).lerp(a.to, k));
      controls.target.lerp(a.target, 0.12);
      if (a.t >= 1) anim.current = null;
    }
  }, -1);
  return null;
}
