import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import { PLANETS, type PlanetData, type MoonData } from '../data/bodies';
import { useStore } from '../store';
import { sim } from '../lib/sim';
import { keplerPosition, scaleHelio, planetVisualRadius, moonVisualRadius, moonVisualDistance, moonLocalPosition, moonAngle, spinAngle, orbitPath, SUN_VISUAL_RADIUS } from '../lib/orbits';
import { registerBody } from '../lib/registry';
import { useTex } from '../lib/textures';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere, Rings, Label } from '../three/Body';
import { Starfield, Belts, CameraRig } from '../three/Environment';

const DEG = Math.PI / 180;
const ORIGIN = new THREE.Vector3(0, 0, 0);
const GENERIC: string[] = ['rockGrey', 'ice', 'rockBrown', 'pale'];

function useSelectHandlers(id: string) {
  const select = useStore(s => s.select); const focus = useStore(s => s.focus); const setHover = useStore(s => s.setHover);
  return {
    onClick: (e: { stopPropagation: () => void }) => { e.stopPropagation(); select(id); focus(id); },
    onPointerOver: (e: { stopPropagation: () => void }) => { e.stopPropagation(); setHover(id); document.body.style.cursor = 'pointer'; },
    onPointerOut: () => { setHover(null); document.body.style.cursor = 'auto'; },
  };
}

function MoonBody({ mo, idx, planet, planetRef, planetRadius, showLabel, showOrbit }: { mo: MoonData; idx: number; planet: PlanetData; planetRef: React.RefObject<THREE.Object3D | null>; planetRadius: number; showLabel: boolean; showOrbit: boolean }) {
  const ref = useRef<THREE.Group>(null!); const meshRef = useRef<THREE.Mesh>(null!);
  const r = moonVisualRadius(mo); const dist = moonVisualDistance(planet, idx);
  const handlers = useSelectHandlers(mo.id);
  useEffect(() => { registerBody(mo.id, ref.current, r); return () => registerBody(mo.id, null, 0); }, [mo.id, r]);
  useFrame(() => {
    moonLocalPosition(mo, dist, sim.days, ref.current.position);
    meshRef.current.rotation.y = moonAngle(mo, sim.days) + Math.PI;
  }, -2);
  const circle = useMemo(() => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * dist, 0, Math.sin(a) * dist); }), [dist]);
  return (
    <>
      {showOrbit && <Line points={circle} color="#6b8fb3" lineWidth={1} transparent opacity={0.35} />}
      <group ref={ref}>
        <BodyMesh meshRef={meshRef} radius={r} texture={mo.texture} color={GENERIC.includes(mo.texture) ? mo.color : '#ffffff'} segments={40} sunPos={ORIGIN} sunRadius={SUN_VISUAL_RADIUS} occluder={{ ref: planetRef, radius: planetRadius }} {...handlers} />
        {mo.id === 'titan' && <Atmosphere radius={r} color="#f0a040" intensity={0.8} scale={1.1} sunPos={ORIGIN} />}
        <Label id={mo.id} text={mo.name} offset={r * 1.7 + 0.1} kind="moon" visible={showLabel} />
      </group>
    </>
  );
}

function PlanetSystem({ data }: { data: PlanetData }) {
  const orbitRef = useRef<THREE.Group>(null!); const tiltRef = useRef<THREE.Group>(null!); const meshRef = useRef<THREE.Mesh>(null!);
  const trueDistance = useStore(s => s.trueDistance); const showMoons = useStore(s => s.showMoons); const showLabels = useStore(s => s.showLabels);
  const showMoonLabels = useStore(s => s.showMoonLabels); const showOrbits = useStore(s => s.showOrbits); const focusId = useStore(s => s.focusId);
  const visR = planetVisualRadius(data);
  const ringTex = useTex('saturnRing');
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const handlers = useSelectHandlers(data.id);
  useEffect(() => { registerBody(data.id, orbitRef.current, visR); return () => registerBody(data.id, null, 0); }, [data.id, visR]);
  useFrame(() => {
    keplerPosition(data.elements!, sim.days, tmp); scaleHelio(tmp, trueDistance); orbitRef.current.position.copy(tmp);
    meshRef.current.rotation.y = spinAngle(data.dayHours, sim.days);
  }, -2);
  const active = focusId === data.id || data.moons.some(mo => mo.id === focusId);
  const bigRings = !!data.rings && data.rings.opacity > 0.5;
  const ringShadow = bigRings && data.rings ? { map: ringTex, inner: visR * data.rings.inner, outer: visR * data.rings.outer, ref: tiltRef } : undefined;
  const isEarth = data.id === 'earth';
  const roughMix = isEarth ? 0.5 : data.id === 'venus' ? 0.85 : data.kind === 'planet' && data.radiusKm > 20000 ? 0.55 : data.id === 'mars' ? 0.3 : 0.05;
  return (
    <group ref={orbitRef}>
      <group ref={tiltRef} rotation-x={data.tilt * DEG}>
        <BodyMesh meshRef={meshRef} radius={visR} texture={data.texture} nightTexture={isEarth ? 'earthNight' : undefined} specular={isEarth ? 1 : 0} roughMix={roughMix} segments={isEarth ? 96 : 72} sunPos={ORIGIN} sunRadius={SUN_VISUAL_RADIUS} ringShadow={ringShadow} {...handlers} />
        {isEarth && <Clouds radius={visR} sunPos={ORIGIN} sunRadius={SUN_VISUAL_RADIUS} />}
        {data.rings && <Rings inner={visR * data.rings.inner} outer={visR * data.rings.outer} texture={bigRings ? 'saturnRing' : undefined} color={data.rings.color} opacity={data.rings.opacity} sunPos={ORIGIN} sunRadius={SUN_VISUAL_RADIUS} planetRef={orbitRef} planetRadius={visR} />}
        {showMoons && data.moons.map((mo, i) => <MoonBody key={mo.id} mo={mo} idx={i} planet={data} planetRef={orbitRef} planetRadius={visR} showLabel={showLabels && showMoonLabels && active} showOrbit={showOrbits && active} />)}
      </group>
      <Atmosphere radius={visR} color={data.atmo.color} intensity={data.atmo.intensity} scale={data.atmo.scale} sunPos={ORIGIN} />
      <Label id={data.id} text={data.name} offset={visR * 1.5 + 0.35} visible={showLabels} color={data.color} />
    </group>
  );
}

function OrbitLine({ p }: { p: PlanetData }) {
  const trueDistance = useStore(s => s.trueDistance); const selected = useStore(s => s.selectedId === p.id || s.hoverId === p.id);
  const pts = useMemo(() => orbitPath(p, sim.days, trueDistance), [p, trueDistance]);
  return <Line points={pts} color={selected ? p.color : '#5d7fa6'} lineWidth={selected ? 1.6 : 1} transparent opacity={selected ? 0.9 : 0.38} />;
}

export function SolarSystemScene() {
  const showOrbits = useStore(s => s.showOrbits); const showBelts = useStore(s => s.showBelts); const trueDistance = useStore(s => s.trueDistance); const showLabels = useStore(s => s.showLabels);
  const sunRef = useRef<THREE.Group>(null!);
  const handlers = useSelectHandlers('sun');
  const camera = useThree(s => s.camera);
  useEffect(() => { registerBody('sun', sunRef.current, SUN_VISUAL_RADIUS); return () => registerBody('sun', null, 0); }, []);
  useEffect(() => { camera.position.set(0, 70, 190); camera.lookAt(0, 0, 0); }, [camera]);
  return (
    <>
      <Starfield />
      <ambientLight intensity={0.1} />
      <group ref={sunRef}>
        <Sun radius={SUN_VISUAL_RADIUS} {...handlers} />
        <Label id="sun" text="Sun" offset={SUN_VISUAL_RADIUS * 1.35} kind="star" color="#ffcf7a" visible={showLabels} />
      </group>
      {PLANETS.map(p => <PlanetSystem key={p.id} data={p} />)}
      {showOrbits && PLANETS.map(p => <OrbitLine key={p.id} p={p} />)}
      {showBelts && <Belts />}
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxDistance={trueDistance ? 12000 : 900} zoomSpeed={1.1} />
      <CameraRig home={[0, 70, 190]} />
    </>
  );
}
