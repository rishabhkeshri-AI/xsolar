import * as THREE from 'three';
import { useEffect, useMemo, useRef, useLayoutEffect, type RefObject, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { BODY_VERT, BODY_FRAG, CLOUD_FRAG, RING_FRAG, ATMO_VERT, ATMO_HALO_FRAG, ATMO_RIM_FRAG, SECTION_VERT, SECTION_FRAG } from '../shaders';
import { useTex } from '../lib/textures';
import type { TexKey, Layer } from '../data/bodies';
import { useStore } from '../store';
import { sim } from '../lib/sim';

export interface Occluder { ref: RefObject<THREE.Object3D | null>; radius: number; atmo?: boolean }
export interface RingShadow { map: THREE.Texture; inner: number; outer: number; ref: RefObject<THREE.Object3D | null> }

export interface BodyMeshProps {
  radius: number; texture: TexKey; color?: string; nightTexture?: TexKey; specular?: number; ambient?: number; roughMix?: number;
  segments?: number; sunPos: THREE.Vector3; sunRadius: number; occluder?: Occluder; occluder2?: Occluder; ringShadow?: RingShadow;
  cutaway?: boolean; meshRef?: RefObject<THREE.Mesh | null>;
  onClick?: (e: ThreeEvent<MouseEvent>) => void; onPointerOver?: (e: ThreeEvent<PointerEvent>) => void; onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  children?: ReactNode;
}

const _q = new THREE.Quaternion();

export function BodyMesh({ radius, texture, color = '#ffffff', nightTexture, specular = 0, ambient = 0.035, roughMix = 0, segments = 64, sunPos, sunRadius, occluder, occluder2, ringShadow, cutaway, meshRef, onClick, onPointerOver, onPointerOut, children }: BodyMeshProps) {
  const map = useTex(texture);
  const night = useTex(nightTexture ?? texture);
  const localRef = useRef<THREE.Mesh>(null!);
  const ref = (meshRef as RefObject<THREE.Mesh>) ?? localRef;

  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, side: THREE.FrontSide,
    uniforms: {
      uMap: { value: null }, uHasMap: { value: 1 }, uColor: { value: new THREE.Color(color) },
      uNightMap: { value: null }, uHasNight: { value: nightTexture ? 1 : 0 },
      uSpecular: { value: specular }, uAmbient: { value: ambient }, uRoughMix: { value: roughMix },
      uSunPos: { value: new THREE.Vector3() }, uSunRadius: { value: sunRadius },
      uOccPos: { value: new THREE.Vector3() }, uOccRadius: { value: 0 }, uOccAtmo: { value: 0 },
      uOcc2Pos: { value: new THREE.Vector3() }, uOcc2Radius: { value: 0 },
      uHasRing: { value: 0 }, uRingMap: { value: null }, uRingCenter: { value: new THREE.Vector3() }, uRingNormal: { value: new THREE.Vector3(0, 1, 0) }, uRingInner: { value: 0 }, uRingOuter: { value: 0 },
      uHasClip: { value: 0 },
    },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { mat.dispose(); }, [mat]);
  useLayoutEffect(() => {
    mat.uniforms.uMap.value = map; mat.uniforms.uNightMap.value = night; mat.uniforms.uHasNight.value = nightTexture ? 1 : 0;
    mat.uniforms.uColor.value.set(color); mat.uniforms.uSpecular.value = specular; mat.uniforms.uAmbient.value = ambient; mat.uniforms.uRoughMix.value = roughMix;
    mat.uniforms.uHasClip.value = cutaway ? 1 : 0; mat.side = cutaway ? THREE.DoubleSide : THREE.FrontSide;
    if (ringShadow) { mat.uniforms.uHasRing.value = 1; mat.uniforms.uRingMap.value = ringShadow.map; mat.uniforms.uRingInner.value = ringShadow.inner; mat.uniforms.uRingOuter.value = ringShadow.outer; }
    else mat.uniforms.uHasRing.value = 0;
  }, [map, night, nightTexture, color, specular, ambient, roughMix, cutaway, ringShadow, mat]);

  useFrame(() => {
    const u = mat.uniforms;
    u.uSunPos.value.copy(sunPos); u.uSunRadius.value = sunRadius;
    if (occluder?.ref.current) { occluder.ref.current.getWorldPosition(u.uOccPos.value); u.uOccRadius.value = occluder.radius; u.uOccAtmo.value = occluder.atmo ? 1 : 0; }
    else u.uOccRadius.value = 0;
    if (occluder2?.ref.current) { occluder2.ref.current.getWorldPosition(u.uOcc2Pos.value); u.uOcc2Radius.value = occluder2.radius; }
    else u.uOcc2Radius.value = 0;
    if (ringShadow?.ref.current) {
      ringShadow.ref.current.getWorldPosition(u.uRingCenter.value);
      ringShadow.ref.current.getWorldQuaternion(_q);
      u.uRingNormal.value.set(0, 1, 0).applyQuaternion(_q);
    }
  });

  return (
    <mesh ref={ref} material={mat} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <sphereGeometry args={[radius, segments, segments]} />
      {children}
    </mesh>
  );
}

export function Clouds({ radius, sunPos, sunRadius, occluder, opacity = 0.9, speed = 1 }: { radius: number; sunPos: THREE.Vector3; sunRadius: number; occluder?: Occluder; opacity?: number; speed?: number }) {
  const map = useTex('earthClouds', false);
  const ref = useRef<THREE.Mesh>(null!);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: BODY_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false,
    uniforms: { uMap: { value: map }, uSunPos: { value: new THREE.Vector3() }, uSunRadius: { value: sunRadius }, uOccPos: { value: new THREE.Vector3() }, uOccRadius: { value: 0 }, uOpacity: { value: opacity } },
  }), [map]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => {
    const u = mat.uniforms; u.uSunPos.value.copy(sunPos); u.uSunRadius.value = sunRadius; u.uOpacity.value = opacity;
    if (occluder?.ref.current) { occluder.ref.current.getWorldPosition(u.uOccPos.value); u.uOccRadius.value = occluder.radius; } else u.uOccRadius.value = 0;
    ref.current.rotation.y = (sim.days * 24 / 23.934) * Math.PI * 2 * 1.06 * speed;
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={2}>
      <sphereGeometry args={[radius * 1.012, 64, 64]} />
    </mesh>
  );
}

export function Atmosphere({ radius, color, intensity = 1, scale = 1.08, sunPos }: { radius: number; color: string; intensity?: number; scale?: number; sunPos: THREE.Vector3 }) {
  const group = useRef<THREE.Group>(null!);
  const halo = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: ATMO_VERT, fragmentShader: ATMO_HALO_FRAG, transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity }, uInner: { value: -Math.sqrt(1 - 1 / (scale * scale)) }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uFalloff: { value: 2.4 } },
  }), [color, intensity, scale]);
  const rim = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: ATMO_VERT, fragmentShader: ATMO_RIM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity * 0.9 }, uSunDir: { value: new THREE.Vector3(1, 0, 0) } },
  }), [color, intensity]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    group.current.getWorldPosition(tmp);
    tmp.subVectors(sunPos, tmp).normalize();
    halo.uniforms.uSunDir.value.copy(tmp); rim.uniforms.uSunDir.value.copy(tmp);
  });
  return (
    <group ref={group}>
      <mesh material={halo} scale={scale} renderOrder={3}><sphereGeometry args={[radius, 48, 48]} /></mesh>
      <mesh material={rim} scale={1.015} renderOrder={3}><sphereGeometry args={[radius, 48, 48]} /></mesh>
    </group>
  );
}

export function Rings({ inner, outer, texture, color = '#ffffff', opacity = 1, sunPos, sunRadius, planetRef, planetRadius }: { inner: number; outer: number; texture?: TexKey; color?: string; opacity?: number; sunPos: THREE.Vector3; sunRadius: number; planetRef: RefObject<THREE.Object3D | null>; planetRadius: number }) {
  const map = useTex(texture ?? 'saturnRing');
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(inner, outer, 192, 1);
    const pos = g.attributes.position; const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i); const d = Math.sqrt(x * x + y * y);
      uv.setXY(i, (d - inner) / (outer - inner), 0.5);
    }
    return g;
  }, [inner, outer]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: BODY_VERT, fragmentShader: RING_FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: { uMap: { value: map }, uHasMap: { value: texture ? 1 : 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uSunPos: { value: new THREE.Vector3() }, uSunRadius: { value: sunRadius }, uPlanetPos: { value: new THREE.Vector3() }, uPlanetRadius: { value: planetRadius } },
  }), [map, texture, color, opacity, sunRadius, planetRadius]);
  useFrame(() => {
    mat.uniforms.uSunPos.value.copy(sunPos);
    if (planetRef.current) planetRef.current.getWorldPosition(mat.uniforms.uPlanetPos.value);
  });
  return <mesh geometry={geo} material={mat} rotation-x={-Math.PI / 2} renderOrder={1} />;
}

export function CrossSection({ radius, layers }: { radius: number; layers: Layer[] }) {
  const mat = useMemo(() => {
    const fr = new Array(6).fill(1); const col = new Array(6).fill(0).map(() => new THREE.Color('#888'));
    layers.forEach((l, i) => { if (i < 6) { fr[i] = l.fraction; col[i].set(l.color); } });
    return new THREE.ShaderMaterial({ vertexShader: SECTION_VERT, fragmentShader: SECTION_FRAG, side: THREE.DoubleSide, uniforms: { uFr: { value: fr }, uCol: { value: col }, uCount: { value: Math.min(layers.length, 6) }, uRadius: { value: radius }, uTime: { value: 0 } } });
  }, [radius, layers]);
  useFrame(() => { mat.uniforms.uTime.value = sim.elapsed; });
  return (
    <group>
      <mesh material={mat}><circleGeometry args={[radius * 0.999, 96, -Math.PI / 2, Math.PI]} /></mesh>
      <mesh material={mat} rotation-y={Math.PI / 2}><circleGeometry args={[radius * 0.999, 96, Math.PI / 2, Math.PI]} /></mesh>
    </group>
  );
}

export function Label({ id, text, offset, kind = 'planet', color = '#9fd3ff', visible = true, sub }: { id: string; text: string; offset: number; kind?: 'planet' | 'moon' | 'star' | 'info'; color?: string; visible?: boolean; sub?: string }) {
  const select = useStore(s => s.select); const focus = useStore(s => s.focus); const setHover = useStore(s => s.setHover);
  const selected = useStore(s => s.selectedId === id); const hovered = useStore(s => s.hoverId === id);
  if (!visible) return null;
  const size = kind === 'moon' ? 'text-[10px] px-1.5 py-[1px]' : kind === 'star' ? 'text-[12px] px-2.5 py-[3px] font-semibold tracking-wider' : 'text-[11px] px-2 py-[2px] tracking-wide';
  return (
    <Html position={[0, offset, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <button
        onClick={(e) => { e.stopPropagation(); if (kind !== 'info') { select(id); focus(id); } }}
        onPointerEnter={() => setHover(id)} onPointerLeave={() => setHover(null)}
        className={`pointer-events-auto select-none whitespace-nowrap rounded-full border backdrop-blur-sm transition-all duration-150 font-mono uppercase ${size} ${selected ? 'bg-cyan-400/25 border-cyan-300 text-white shadow-[0_0_14px_rgba(56,189,248,0.6)]' : hovered ? 'bg-white/15 border-white/50 text-white' : 'bg-black/35 border-white/15 text-white/80 hover:bg-white/10'}`}
        style={{ color: selected || hovered ? '#fff' : color, textShadow: '0 1px 3px #000' }}
      >
        {text}{sub && <span className="ml-1 opacity-60 normal-case">{sub}</span>}
      </button>
    </Html>
  );
}
