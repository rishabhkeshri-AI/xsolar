import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { SUN_VERT, SUN_FRAG, CORONA_VERT, CORONA_FRAG } from '../shaders';
import { useTex } from '../lib/textures';
import { sim } from '../lib/sim';

interface SunProps {
  radius: number;
  position?: [number, number, number];
  intensity?: number;
  light?: boolean;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  children?: React.ReactNode;
  cutaway?: boolean;
}

export function Sun({ radius, position = [0, 0, 0], intensity = 2.1, light = true, onClick, onPointerOver, onPointerOut, children }: SunProps) {
  const map = useTex('sun');
  const mesh = useRef<THREE.Mesh>(null!);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SUN_VERT, fragmentShader: SUN_FRAG,
    uniforms: { uTime: { value: 0 }, uMap: { value: map }, uIntensity: { value: intensity } },
  }), [map, intensity]);

  const coronaInner = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: CORONA_VERT, fragmentShader: CORONA_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffb46a') }, uIntensity: { value: 1.6 }, uInner: { value: 0.72 } },
  }), []);
  const coronaOuter = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: CORONA_VERT, fragmentShader: CORONA_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 10 }, uColor: { value: new THREE.Color('#ff8f3a') }, uIntensity: { value: 0.55 }, uInner: { value: 0.22 } },
  }), []);

  useFrame(() => {
    mat.uniforms.uTime.value = sim.elapsed;
    coronaInner.uniforms.uTime.value = sim.elapsed;
    coronaOuter.uniforms.uTime.value = sim.elapsed * 0.7 + 10;
    if (mesh.current) mesh.current.rotation.y = (sim.days / 25.38) * Math.PI * 2;
  });

  return (
    <group position={position}>
      <mesh ref={mesh} material={mat} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
        <sphereGeometry args={[radius, 96, 96]} />
      </mesh>
      <Billboard>
        <mesh material={coronaInner} renderOrder={5}>
          <planeGeometry args={[radius * 2.75, radius * 2.75]} />
        </mesh>
        <mesh material={coronaOuter} renderOrder={4}>
          <planeGeometry args={[radius * 9, radius * 9]} />
        </mesh>
      </Billboard>
      {light && <pointLight intensity={3} decay={0} color="#fff4e0" />}
      {children}
    </group>
  );
}
