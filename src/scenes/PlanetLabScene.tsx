import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import { getPlanet, type MoonData, type PlanetData } from '../data/bodies';
import { useStore } from '../store';
import { sim } from '../lib/sim';
import { moonLocalPosition, moonAngle, spinAngle, moonVisualRadius } from '../lib/orbits';
import { registerBody } from '../lib/registry';
import { useTex } from '../lib/textures';
import { Sun } from '../three/Sun';
import { BodyMesh, Clouds, Atmosphere, Rings, Label, CrossSection } from '../three/Body';
import { Starfield, CameraRig } from '../three/Environment';

const DEG = Math.PI / 180;
const SUN_POS = new THREE.Vector3(900, 0, 0); const SUN_R = 18;
const GENERIC: string[] = ['rockGrey', 'ice', 'rockBrown', 'pale'];

function LabMoon({ mo, idx, planet, R, planetRef }: { mo: MoonData; idx: number; planet: PlanetData; R: number; planetRef: React.RefObject<THREE.Object3D | null> }) {
  const ref = useRef<THREE.Group>(null!); const mesh = useRef<THREE.Mesh>(null!);
  const select = useStore(s => s.select); const focus = useStore(s => s.focus); const setHover = useStore(s => s.setHover);
  const r = Math.max(0.22, moonVisualRadius(mo) * (R / Math.pow(planet.radiusKm / 6371, 0.6)) * 0.9);
  const dist = R * ((planet.rings && planet.rings.opacity > 0.5 ? 2.7 : 1.9) + 0.7 * idx) + r;
  useEffect(() => { registerBody(mo.id, ref.current, r); return () => registerBody(mo.id, null, 0); }, [mo.id, r]);
  useFrame(() => { moonLocalPosition(mo, dist, sim.days, ref.current.position); mesh.current.rotation.y = moonAngle(mo, sim.days) + Math.PI; }, -2);
  const circle = useMemo(() => Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * dist, 0, Math.sin(a) * dist); }), [dist]);
  return (
    <>
      <Line points={circle} color="#6b8fb3" lineWidth={1} transparent opacity={0.3} />
      <group ref={ref}>
        <BodyMesh meshRef={mesh} radius={r} texture={mo.texture} color={GENERIC.includes(mo.texture) ? mo.color : '#ffffff'} segments={48} sunPos={SUN_POS} sunRadius={SUN_R} occluder={{ ref: planetRef, radius: R }}
          onClick={(e) => { e.stopPropagation(); select(mo.id); focus(mo.id); }} onPointerOver={(e) => { e.stopPropagation(); setHover(mo.id); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHover(null); document.body.style.cursor = 'auto'; }} />
        {mo.id === 'titan' && <Atmosphere radius={r} color="#f0a040" intensity={0.9} scale={1.12} sunPos={SUN_POS} />}
        <Label id={mo.id} text={mo.name} offset={r * 1.7 + 0.15} kind="moon" />
      </group>
    </>
  );
}

export function PlanetLabScene() {
  const id = useStore(s => s.labPlanet); const cutaway = useStore(s => s.labCutaway); const alt = useStore(s => s.labAlt); const showOrbits = useStore(s => s.showOrbits);
  const select = useStore(s => s.select); const focus = useStore(s => s.focus);
  const p = getPlanet(id) ?? getPlanet('mars')!;
  const R = 5;
  const ref = useRef<THREE.Group>(null!); const tilt = useRef<THREE.Group>(null!); const mesh = useRef<THREE.Mesh>(null!);
  const ringTex = useTex('saturnRing');
  const camera = useThree(s => s.camera);
  useEffect(() => { camera.position.set(0, R * 1.6, R * 5.2); camera.lookAt(0, 0, 0); focus(null); select(p.id); }, [p.id, camera, focus, select]);
  useEffect(() => { registerBody(p.id, ref.current, R); return () => registerBody(p.id, null, 0); }, [p.id]);
  useFrame(() => { if (mesh.current) mesh.current.rotation.y = spinAngle(p.dayHours, sim.days); }, -2);
  const isSun = p.id === 'sun'; const isEarth = p.id === 'earth';
  const bigRings = !!p.rings && p.rings.opacity > 0.5;
  const ringShadow = bigRings && p.rings ? { map: ringTex, inner: R * p.rings.inner, outer: R * p.rings.outer, ref: tilt } : undefined;
  const roughMix = isEarth ? 0.5 : p.id === 'venus' ? 0.85 : p.radiusKm > 20000 ? 0.55 : p.id === 'mars' ? 0.3 : 0.05;
  const texture = p.id === 'venus' && alt ? 'venusSurface' : p.texture;
  const latRings = useMemo(() => [-60, -30, 0, 30, 60].map(lat => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; const rr = R * 1.002 * Math.cos(lat * DEG); return new THREE.Vector3(Math.cos(a) * rr, R * 1.002 * Math.sin(lat * DEG), Math.sin(a) * rr); })), []);
  return (
    <>
      <Starfield />
      <ambientLight intensity={0.06} />
      <Sun radius={SUN_R} position={SUN_POS.toArray()} intensity={2.3} light={false} />
      <Html position={[SUN_POS.x, SUN_R * 2.4, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[11px] uppercase tracking-widest text-amber-200/90">Sunlight from here ☀</div></Html>
      <group ref={ref}>
        {isSun ? (
          <Sun radius={R} intensity={2.1} light={false} onClick={(e) => { e.stopPropagation(); select('sun'); }} />
        ) : (
          <group ref={tilt} rotation-x={p.tilt * DEG}>
            <BodyMesh meshRef={mesh} radius={R} texture={texture} nightTexture={isEarth ? 'earthNight' : undefined} specular={isEarth && !alt ? 1 : 0} roughMix={roughMix} segments={128} sunPos={SUN_POS} sunRadius={SUN_R} ringShadow={ringShadow} cutaway={cutaway}
              onClick={(e) => { e.stopPropagation(); select(p.id); focus(p.id); }} />
            {cutaway && <CrossSection radius={R} layers={p.interior} />}
            {isEarth && !cutaway && <Clouds radius={R} sunPos={SUN_POS} sunRadius={SUN_R} />}
            {p.rings && <Rings inner={R * p.rings.inner} outer={R * p.rings.outer} texture={bigRings ? 'saturnRing' : undefined} color={p.rings.color} opacity={p.rings.opacity} sunPos={SUN_POS} sunRadius={SUN_R} planetRef={ref} planetRadius={R} />}
            <Line points={[[0, -R * 1.45, 0], [0, R * 1.45, 0]]} color="#7dd3fc" lineWidth={1.2} transparent opacity={0.6} />
            {alt && !cutaway && latRings.map((pts, i) => <Line key={i} points={pts} color="#ffffff" lineWidth={i === 2 ? 1.2 : 0.7} transparent opacity={i === 2 ? 0.5 : 0.25} />)}
            <Html position={[0, R * 1.5, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}><div className="font-mono text-[10px] uppercase tracking-widest text-sky-200/80 whitespace-nowrap">N · axis tilt {p.tilt.toFixed(1)}°</div></Html>
            {showOrbits && p.moons.map((mo, i) => <LabMoon key={mo.id} mo={mo} idx={i} planet={p} R={R} planetRef={ref} />)}
          </group>
        )}
        {!cutaway && !isSun && <Atmosphere radius={R} color={p.atmo.color} intensity={p.atmo.intensity} scale={p.atmo.scale} sunPos={SUN_POS} />}
        <Label id={p.id} text={p.name} offset={R * 1.75} color={p.color} kind={isSun ? 'star' : 'planet'} />
      </group>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={R * 1.2} maxDistance={600} />
      <CameraRig home={[0, R * 1.6, R * 5.2]} />
    </>
  );
}
