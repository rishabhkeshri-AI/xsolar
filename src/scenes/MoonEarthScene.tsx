import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useStore } from '../store';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere, Label } from '../three/Body';
import { Starfield } from '../three/Environment';

const DEG = Math.PI / 180;
export const SYNODIC = 29.530589;
const RE = 2; const RM = RE * 0.2727; const SUN_D = 1500; const SUN_R = 7; const INCL = 5.145 * DEG;
const PERIGEE = 363300 / 6371; const APOGEE = 405500 / 6371; // Earth radii

export type EclipseKind = 'none' | 'penumbral' | 'partial' | 'total' | 'annular';
/** Shared mutable state between the 3D scene, the inset view and the UI. */
export const phaseSim = {
  age: 7.4, offset: 0, earthPos: new THREE.Vector3(0, 0, 0), moonPos: new THREE.Vector3(12, 0, 0), sunPos: new THREE.Vector3(SUN_D, 0, 0),
  moonR: RM, earthR: RE, sunR: SUN_R, solar: 'none' as EclipseKind, lunar: 'none' as EclipseKind, moonDistKm: 384400, illum: 0.5,
};

export function moonDistanceUnits(trueScale: boolean, f: number) {
  const re = PERIGEE + (APOGEE - PERIGEE) * f;
  return trueScale ? re * RE : (re / 60.34) * 12;
}
const _axis = new THREE.Vector3(); const _q = new THREE.Quaternion();
export function moonPosition(age: number, nodeAngleDeg: number, inclined: boolean, D: number, out: THREE.Vector3) {
  const phi = (age / SYNODIC) * Math.PI * 2;
  out.set(Math.cos(phi) * D, 0, -Math.sin(phi) * D);
  if (inclined) { _axis.set(Math.cos(nodeAngleDeg * DEG), 0, -Math.sin(nodeAngleDeg * DEG)); _q.setFromAxisAngle(_axis, INCL); out.applyQuaternion(_q); }
  return out;
}

export function phaseName(age: number) {
  const a = ((age % SYNODIC) + SYNODIC) % SYNODIC;
  if (a < 1 || a > SYNODIC - 1) return 'New Moon';
  if (a < 6.38) return 'Waxing Crescent';
  if (a < 8.38) return 'First Quarter';
  if (a < 13.77) return 'Waxing Gibbous';
  if (a < 15.77) return 'Full Moon';
  if (a < 21.15) return 'Waning Gibbous';
  if (a < 23.15) return 'Third Quarter';
  return 'Waning Crescent';
}

const _dir = new THREE.Vector3(); const _rel = new THREE.Vector3();
function shadowOn(sun: THREE.Vector3, sunR: number, occ: THREE.Vector3, occR: number, tgt: THREE.Vector3, tgtR: number, lunar: boolean): EclipseKind {
  _dir.subVectors(occ, sun); const dSO = _dir.length(); _dir.divideScalar(dSO);
  _rel.subVectors(tgt, sun); const t = _rel.dot(_dir); if (t < dSO) return 'none';
  const perp = _rel.addScaledVector(_dir, -t).length();
  const x = t - dSO;
  const pen = occR + (x * (sunR + occR)) / dSO;
  const umb = occR - (x * (sunR - occR)) / dSO;
  if (lunar) {
    if (perp + tgtR < umb) return 'total';
    if (perp - tgtR < umb) return 'partial';
    if (perp - tgtR < pen) return 'penumbral';
    return 'none';
  }
  if (perp > tgtR + pen) return 'none';
  if (perp < tgtR * 0.98 + Math.abs(umb)) return umb > 0 ? 'total' : 'annular';
  return 'partial';
}

function ShadowCones({ sunPos, sunR, occRef, occR, length, color = '#000000', showAnt = true }: { sunPos: THREE.Vector3; sunR: number; occRef: React.RefObject<THREE.Object3D | null>; occR: number; length: number; color?: string; showAnt?: boolean }) {
  const umbra = useRef<THREE.Mesh>(null!); const pen = useRef<THREE.Mesh>(null!); const ant = useRef<THREE.Mesh>(null!);
  const occ = useMemo(() => new THREE.Vector3(), []); const dir = useMemo(() => new THREE.Vector3(), []); const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  // Nominal geometry (occluder is near the origin, Sun far away): decides whether the umbra tip lies inside the drawn length.
  const d0 = sunPos.length() || 1; const L0 = (d0 * occR) / (sunR - occR); const frustum = L0 > length;
  const penGeo = useMemo(() => new THREE.CylinderGeometry(occR, occR + (length * (sunR + occR)) / d0, length, 48, 1, true), [occR, sunR, length, d0]);
  const umbGeo = useMemo(() => frustum ? new THREE.CylinderGeometry(occR, occR * (1 - length / L0), length, 48, 1, true) : new THREE.ConeGeometry(1, 1, 48, 1, true), [frustum, occR, length, L0]);
  useFrame(() => {
    if (!occRef.current) return;
    occRef.current.getWorldPosition(occ);
    dir.subVectors(occ, sunPos); const d = dir.length(); dir.divideScalar(d);
    const L = (d * occR) / (sunR - occR);
    const q2 = _q.setFromUnitVectors(up, _dir.copy(dir).negate());
    pen.current.position.copy(occ).addScaledVector(dir, length / 2); pen.current.quaternion.copy(q2);
    if (frustum) { umbra.current.position.copy(occ).addScaledVector(dir, length / 2); umbra.current.quaternion.copy(q2); umbra.current.scale.set(1, 1, 1); }
    else { umbra.current.position.copy(occ).addScaledVector(dir, L / 2); umbra.current.quaternion.copy(_q.setFromUnitVectors(up, dir)); umbra.current.scale.set(occR, L, occR); }
    const La = Math.max(0, length - L); const Ra = (La * occR) / L;
    ant.current.visible = showAnt && !frustum && La > 0.01;
    if (ant.current.visible) { ant.current.position.copy(occ).addScaledVector(dir, L + La / 2); ant.current.quaternion.copy(q2); ant.current.scale.set(Math.max(Ra, 1e-4), Math.max(La, 1e-4), Math.max(Ra, 1e-4)); }
  });
  return (
    <group>
      <mesh ref={umbra} geometry={umbGeo} renderOrder={6}>
        <meshBasicMaterial color={color} transparent opacity={0.42} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={pen} geometry={penGeo} renderOrder={6}>
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.09} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ant} renderOrder={6}>
        <coneGeometry args={[1, 1, 32, 1, true]} />
        <meshBasicMaterial color="#9aa8ff" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ViewCamera({ variant, earthRef, moonRef, controlsEnabled }: { variant: 'phases' | 'eclipse'; earthRef: React.RefObject<THREE.Object3D | null>; moonRef: React.RefObject<THREE.Object3D | null>; controlsEnabled: (v: boolean) => void }) {
  const view = useStore(s => s.eclipseView); const type = useStore(s => s.eclipseType); const trueScale = useStore(s => s.phaseTrueScale);
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera; const controls = useThree(s => s.controls) as OrbitControlsImpl | null;
  const e = useMemo(() => new THREE.Vector3(), []); const m = useMemo(() => new THREE.Vector3(), []); const n = useMemo(() => new THREE.Vector3(), []); const p = useMemo(() => new THREE.Vector3(), []);
  const effView = variant === 'phases' ? 'space' : view;
  useEffect(() => {
    const dist = trueScale ? 1 : 0.18;
    if (effView === 'space') {
      camera.fov = 45; camera.up.set(0, 1, 0); camera.updateProjectionMatrix();
      if (variant === 'phases') camera.position.set(14, 20, 32).multiplyScalar(trueScale ? 4.5 : 1);
      else if (type === 'solar') camera.position.set(-40, 50, 190).multiplyScalar(dist); else camera.position.set(60, 50, -190).multiplyScalar(dist);
      if (controls) { controls.target.set(type === 'lunar' && variant === 'eclipse' ? -60 * dist : 0, 0, 0); controls.update(); }
      controlsEnabled(true);
    } else if (effView === 'top') {
      camera.fov = 45; camera.up.set(0, 1, 0); camera.updateProjectionMatrix();
      camera.position.set(type === 'solar' ? 60 * dist : -60 * dist, 250 * dist, 45 * dist);
      if (controls) { controls.target.set(type === 'solar' ? 60 * dist : -60 * dist, 0, 0); controls.update(); }
      controlsEnabled(true);
    } else { camera.fov = type === 'solar' ? 4 : 3; camera.updateProjectionMatrix(); controlsEnabled(false); }
    return () => { camera.fov = 45; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); };
  }, [effView, type, trueScale, variant, camera, controls, controlsEnabled]);
  useFrame(() => {
    if (effView !== 'earth' || !earthRef.current || !moonRef.current) return;
    earthRef.current.getWorldPosition(e); moonRef.current.getWorldPosition(m);
    if (type === 'solar') {
      _dir.subVectors(m, phaseSim.sunPos).normalize(); _rel.subVectors(e, phaseSim.sunPos); const t = _rel.dot(_dir);
      p.copy(phaseSim.sunPos).addScaledVector(_dir, t); const perp = p.distanceTo(e);
      if (perp < RE) { p.copy(phaseSim.sunPos).addScaledVector(_dir, t - Math.sqrt(RE * RE - perp * perp)); } else { p.sub(e).normalize().multiplyScalar(RE).add(e); }
      n.subVectors(p, e).normalize(); camera.position.copy(p).addScaledVector(n, 0.07); camera.up.copy(n); camera.lookAt(phaseSim.sunPos);
    } else {
      n.subVectors(m, e).normalize(); camera.position.copy(e).addScaledVector(n, RE * 1.02); camera.up.set(0, 1, 0); camera.lookAt(m);
    }
  }, 0);
  return null;
}

function LivePhaseLabel({ offset }: { offset: number }) {
  const [name, setName] = useState(() => phaseName(phaseSim.age));
  useEffect(() => { const t = setInterval(() => setName(phaseName(phaseSim.age)), 150); return () => clearInterval(t); }, []);
  return <Label id="moon" text={name} offset={offset} color="#e5e7eb" kind="moon" />;
}

export function MoonEarthScene({ variant }: { variant: 'phases' | 'eclipse' }) {
  const s = useStore();
  const trueScale = s.phaseTrueScale; const inclined = variant === 'eclipse' ? true : s.showInclination;
  const nodeAngle = variant === 'eclipse' ? s.eclipseLat * 20 : s.nodeAngle;
  const D = moonDistanceUnits(trueScale, variant === 'eclipse' ? s.moonDistance : 0.5);
  const earthGroup = useRef<THREE.Group>(null!); const earthSpin = useRef<THREE.Mesh>(null!); const moonGroup = useRef<THREE.Group>(null!); const moonMesh = useRef<THREE.Mesh>(null!);
  const [ctrlEnabled, setCtrlEnabled] = useState(true);
  const sunPos = phaseSim.sunPos; sunPos.set(SUN_D, 0, 0);
  const pushT = useRef(0);

  useEffect(() => { phaseSim.age = s.phaseAge; }, [s.phaseAge]);
  useEffect(() => { phaseSim.offset = s.eclipseOffset; }, [s.eclipseOffset]);
  useEffect(() => { phaseSim.moonR = RM; phaseSim.earthR = RE; phaseSim.sunR = SUN_R; }, []);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1);
    let age: number;
    if (variant === 'phases') {
      if (s.phasePlaying) phaseSim.age = (phaseSim.age + d * s.phaseSpeed * (SYNODIC / 30)) % SYNODIC;
      age = phaseSim.age;
    } else {
      if (s.eclipsePlaying) { phaseSim.offset += d * 0.06; if (phaseSim.offset > 1) phaseSim.offset = -1; }
      age = (s.eclipseType === 'solar' ? 0 : SYNODIC / 2) + phaseSim.offset;
    }
    moonPosition(age, nodeAngle, inclined, D, moonGroup.current.position);
    phaseSim.moonPos.copy(moonGroup.current.position); phaseSim.earthPos.set(0, 0, 0);
    earthSpin.current.rotation.y = age * Math.PI * 2 + 2.2;
    moonMesh.current.rotation.y = (age / SYNODIC) * Math.PI * 2 + Math.PI;
    pushT.current += d;
    if (pushT.current > 0.1) {
      pushT.current = 0;
      phaseSim.solar = shadowOn(sunPos, SUN_R, phaseSim.moonPos, RM, phaseSim.earthPos, RE, false);
      phaseSim.lunar = shadowOn(sunPos, SUN_R, phaseSim.earthPos, RE, phaseSim.moonPos, RM, true);
      phaseSim.moonDistKm = (PERIGEE + (APOGEE - PERIGEE) * (variant === 'eclipse' ? s.moonDistance : 0.5)) * 6371;
      const phi = (age / SYNODIC) * Math.PI * 2; phaseSim.illum = (1 - Math.cos(phi)) / 2;
    }
  }, -2);

  const orbitPts = useMemo(() => Array.from({ length: 181 }, (_, i) => moonPosition((i / 180) * SYNODIC, nodeAngle, inclined, D, new THREE.Vector3())), [nodeAngle, inclined, D]);
  const nodeAxis = useMemo(() => new THREE.Vector3(Math.cos(nodeAngle * DEG), 0, -Math.sin(nodeAngle * DEG)), [nodeAngle]);
  const rays = useMemo(() => [-1.6, -0.8, 0, 0.8, 1.6].map(z => [new THREE.Vector3(D * 2.2, 0, z * D * 0.5), new THREE.Vector3(-D * 1.6, 0, z * D * 0.5)] as [THREE.Vector3, THREE.Vector3]), [D]);
  const markers = useMemo(() => [{ a: 0, t: 'New Moon' }, { a: SYNODIC / 4, t: 'First Quarter' }, { a: SYNODIC / 2, t: 'Full Moon' }, { a: (3 * SYNODIC) / 4, t: 'Third Quarter' }].map(k => ({ ...k, p: moonPosition(k.a, nodeAngle, inclined, D * 1.16, new THREE.Vector3()) })), [nodeAngle, inclined, D]);
  const coneLen = variant === 'eclipse' || trueScale ? D * 1.35 : D * 1.6;

  return (
    <>
      <Starfield />
      <ambientLight intensity={0.05} />
      <Sun radius={SUN_R} position={[SUN_D, 0, 0]} intensity={2.4} light={false} />
      <Html position={[SUN_D, SUN_R * 2.5, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="font-mono text-[11px] uppercase tracking-widest text-amber-200/90 whitespace-nowrap drop-shadow">Sun · 149.6 million km</div>
      </Html>

      {/* Ecliptic plane & nodes */}
      <mesh rotation-x={-Math.PI / 2} renderOrder={0}>
        <ringGeometry args={[RE * 1.05, D * 1.3, 96]} />
        <meshBasicMaterial color="#3d7bd9" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * D * 1.3, 0, Math.sin(a) * D * 1.3); })} color="#3d7bd9" lineWidth={1} transparent opacity={0.35} />
      {inclined && <Line points={[nodeAxis.clone().multiplyScalar(-D * 1.3), nodeAxis.clone().multiplyScalar(D * 1.3)]} color="#f472b6" lineWidth={1.2} dashed dashSize={D * 0.04} gapSize={D * 0.03} transparent opacity={0.8} />}
      {inclined && <Html position={nodeAxis.clone().multiplyScalar(D * 1.34).toArray()} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[10px] uppercase tracking-wider text-pink-300 whitespace-nowrap">Line of nodes</div></Html>}
      <Line points={orbitPts} color="#9fd3ff" lineWidth={1.4} transparent opacity={0.7} />
      {variant === 'phases' && rays.map((r, i) => <Line key={i} points={r} color="#ffd98a" lineWidth={1} transparent opacity={0.22} />)}
      {variant === 'phases' && <Html position={[D * 2.1, 0.4, -D * 0.95]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[10px] uppercase tracking-widest text-amber-200/80 whitespace-nowrap">◀ Parallel sunlight</div></Html>}
      {variant === 'phases' && !trueScale && markers.map(k => <Html key={k.t} position={k.p.toArray()} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[9px] uppercase tracking-wider text-white/45 whitespace-nowrap">{k.t}</div></Html>)}

      {/* Earth */}
      <group ref={earthGroup}>
        <group rotation-z={-23.44 * DEG}>
          <BodyMesh meshRef={earthSpin} radius={RE} texture="earthDay" nightTexture="earthNight" specular={1} roughMix={0.5} segments={128} sunPos={sunPos} sunRadius={SUN_R} occluder={{ ref: moonGroup, radius: RM }} />
          <Clouds radius={RE} sunPos={sunPos} sunRadius={SUN_R} occluder={{ ref: moonGroup, radius: RM }} speed={0} />
          <Line points={[[0, -RE * 1.5, 0], [0, RE * 1.5, 0]]} color="#7dd3fc" lineWidth={1} transparent opacity={0.5} />
        </group>
        <Atmosphere radius={RE} color="#5ab0ff" intensity={1.1} scale={1.08} sunPos={sunPos} />
        <Label id="earth" text="Earth" offset={RE * 1.7} color="#9fd3ff" kind="info" />
      </group>

      {/* Moon */}
      <group ref={moonGroup}>
        <BodyMesh meshRef={moonMesh} radius={RM} texture="moon" segments={96} sunPos={sunPos} sunRadius={SUN_R} occluder={{ ref: earthGroup, radius: RE, atmo: true }} ambient={0.02} />
        {variant === 'phases' ? <LivePhaseLabel offset={RM * 2.4} /> : <Label id="moon" text="Moon" offset={RM * 2.4} color="#e5e7eb" kind="moon" />}
      </group>

      {/* Shadow cones */}
      {s.showShadowCones && <ShadowCones sunPos={sunPos} sunR={SUN_R} occRef={earthGroup} occR={RE} length={coneLen} />}
      {s.showShadowCones && <ShadowCones sunPos={sunPos} sunR={SUN_R} occRef={moonGroup} occR={RM} length={D * 1.3} showAnt={true} />}

      <OrbitControls makeDefault enabled={ctrlEnabled} enableDamping dampingFactor={0.08} minDistance={RE * 1.3} maxDistance={2000} />
      <ViewCamera variant={variant} earthRef={earthGroup} moonRef={moonGroup} controlsEnabled={setCtrlEnabled} />
    </>
  );
}

/** Small "view from Earth" render of the Moon used in the side panel. */
function InsetScene() {
  const earthRef = useRef<THREE.Group>(null!); const moonRef = useRef<THREE.Mesh>(null!);
  const sunPos = useMemo(() => new THREE.Vector3(1000, 0, 0), []);
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera;
  useFrame(() => {
    const k = 1 / phaseSim.moonR;
    const e = earthRef.current.position; e.copy(phaseSim.earthPos).sub(phaseSim.moonPos).multiplyScalar(k);
    sunPos.copy(phaseSim.sunPos).sub(phaseSim.moonPos).multiplyScalar(k);
    const dist = e.length(); const surf = (dist - phaseSim.earthR * k) / dist;
    camera.position.copy(e).multiplyScalar(surf); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0);
    const fov = (2 * Math.atan(1.25 / camera.position.length()) * 180) / Math.PI;
    if (Math.abs(camera.fov - fov) > 0.001) { camera.fov = fov; camera.updateProjectionMatrix(); }
    moonRef.current.rotation.y = Math.atan2(-e.z, e.x);
  });
  return (
    <>
      <group ref={earthRef} />
      <BodyMesh meshRef={moonRef} radius={1} texture="moon" segments={64} sunPos={sunPos} sunRadius={phaseSim.sunR / phaseSim.moonR} occluder={{ ref: earthRef, radius: phaseSim.earthR / phaseSim.moonR, atmo: true }} ambient={0.012} />
    </>
  );
}

export function PhaseInset({ size = 200 }: { size?: number }) {
  return (
    <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black" style={{ width: size, height: size }}>
      <Canvas dpr={1} gl={{ antialias: true, powerPreference: 'low-power' }} camera={{ fov: 6, near: 0.1, far: 5000, position: [0, 0, 22] }} style={{ width: size, height: size }}>
        <InsetScene />
      </Canvas>
      <div className="absolute bottom-1 left-0 right-0 text-center font-mono text-[9px] uppercase tracking-widest text-white/50">View from Earth (north up)</div>
    </div>
  );
}
