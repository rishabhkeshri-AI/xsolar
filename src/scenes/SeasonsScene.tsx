import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import { useStore } from '../store';
import { sim } from '../lib/sim';
import { registerBody } from '../lib/registry';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere, Label } from '../three/Body';
import { Starfield, CameraRig } from '../three/Environment';

const DEG = Math.PI / 180; const ORBIT = 70; const RE = 3; const TILT = 23.44;
const ORIGIN = new THREE.Vector3();

export function orbitAngle(day: number) { return ((day - 79.5) / 365.25) * Math.PI * 2; }
export function subsolarLat(day: number) { return TILT * Math.sin(orbitAngle(day)); }
export function dayLength(latDeg: number, day: number): number {
  const phi = latDeg * DEG, dec = subsolarLat(day) * DEG; const x = -Math.tan(phi) * Math.tan(dec);
  if (x <= -1) return 24; if (x >= 1) return 0;
  return (2 * (Math.acos(x) / DEG)) / 15;
}
export const KEY_DAYS = [{ day: 79, name: 'March equinox', date: 'Mar 20' }, { day: 172, name: 'June solstice', date: 'Jun 21' }, { day: 265, name: 'September equinox', date: 'Sep 22' }, { day: 355, name: 'December solstice', date: 'Dec 21' }];

export function SeasonsScene() {
  const day = useStore(s => s.dayOfYear); const lat = useStore(s => s.latitude); const playing = useStore(s => s.seasonsPlaying); const setDay = useStore(s => s.setDayOfYear);
  const earth = useRef<THREE.Group>(null!); const spin = useRef<THREE.Mesh>(null!);
  const camera = useThree(s => s.camera);
  const acc = useRef(day); const pushT = useRef(0);
  useEffect(() => { acc.current = day; }, [day]);
  useEffect(() => { camera.position.set(0, 70, 130); camera.lookAt(0, 0, 0); }, [camera]);
  useEffect(() => { registerBody('earth', earth.current, RE); return () => registerBody('earth', null, 0); }, []);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1);
    if (playing) { acc.current = (acc.current + d * 18) % 365.25; pushT.current += d; if (pushT.current > 0.1) { pushT.current = 0; setDay(acc.current); } }
    const a = orbitAngle(acc.current);
    earth.current.position.set(Math.cos(a) * ORBIT, 0, -Math.sin(a) * ORBIT);
    spin.current.rotation.y = sim.elapsed * 0.35;
  }, -2);
  const orbit = useMemo(() => Array.from({ length: 181 }, (_, i) => { const a = (i / 180) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * ORBIT, 0, -Math.sin(a) * ORBIT); }), []);
  const latRing = useMemo(() => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; const rr = RE * 1.01 * Math.cos(lat * DEG); return new THREE.Vector3(Math.cos(a) * rr, RE * 1.01 * Math.sin(lat * DEG), Math.sin(a) * rr); }), [lat]);
  const tropics = useMemo(() => [TILT, -TILT, 90 - TILT, -(90 - TILT)].map(l => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; const rr = RE * 1.005 * Math.cos(l * DEG); return new THREE.Vector3(Math.cos(a) * rr, RE * 1.005 * Math.sin(l * DEG), Math.sin(a) * rr); })), []);
  return (
    <>
      <Starfield />
      <ambientLight intensity={0.08} />
      <Sun radius={6} intensity={2.1} />
      <Line points={orbit} color="#5d7fa6" lineWidth={1} transparent opacity={0.5} />
      {KEY_DAYS.map(k => { const a = orbitAngle(k.day); return (
        <Html key={k.name} position={[Math.cos(a) * ORBIT * 1.14, 0, -Math.sin(a) * ORBIT * 1.14]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="text-center whitespace-nowrap"><div className="font-mono text-[10px] uppercase tracking-widest text-amber-200/90">{k.name}</div><div className="text-[10px] text-white/50">{k.date}</div></div>
        </Html>); })}
      <group ref={earth}>
        <group rotation-x={TILT * DEG}>
          <BodyMesh meshRef={spin} radius={RE} texture="earthDay" nightTexture="earthNight" specular={1} roughMix={0.5} segments={96} sunPos={ORIGIN} sunRadius={6} />
          <Clouds radius={RE} sunPos={ORIGIN} sunRadius={6} speed={0} />
          <Line points={[[0, -RE * 2.2, 0], [0, RE * 2.2, 0]]} color="#7dd3fc" lineWidth={1.4} transparent opacity={0.8} />
          <Line points={latRing} color="#facc15" lineWidth={2} transparent opacity={0.95} />
          {tropics.map((pts, i) => <Line key={i} points={pts} color="#ffffff" lineWidth={0.8} transparent opacity={0.22} dashed dashSize={0.2} gapSize={0.15} />)}
          <Html position={[0, RE * 2.3, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[10px] uppercase tracking-widest text-sky-200/80 whitespace-nowrap">North pole · axis fixed in space</div></Html>
          <Html position={[0, RE * Math.sin(lat * DEG) + 0.3, RE * Math.cos(lat * DEG) * 1.1]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[10px] text-yellow-300 whitespace-nowrap">{Math.abs(lat).toFixed(0)}°{lat >= 0 ? 'N' : 'S'} latitude</div></Html>
        </group>
        <Atmosphere radius={RE} color="#5ab0ff" intensity={1.1} scale={1.08} sunPos={ORIGIN} />
        <Label id="earth" text="Earth" offset={RE * 1.5 + 0.5} kind="planet" color="#9fd3ff" />
      </group>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={RE * 1.3} maxDistance={600} />
      <CameraRig home={[0, 70, 130]} />
    </>
  );
}
