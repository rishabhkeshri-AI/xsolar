import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from './store';
import { getBody } from './data/bodies';
import { SolarSystemScene } from './scenes/SolarSystemScene';
import { PlanetLabScene } from './scenes/PlanetLabScene';
import { MoonEarthScene } from './scenes/MoonEarthScene';
import { MagnetosphereScene } from './scenes/MagnetosphereScene';
import { SeasonsScene } from './scenes/SeasonsScene';
import { Effects, SimClock } from './three/Environment';
import { TopBar, MobileModeBar } from './ui/TopBar';
import { LeftPanel, LeftOpenTab } from './ui/LeftPanel';
import { RightPanel, RightOpenTab } from './ui/RightPanel';
import { Quiz } from './ui/Quiz';
import { Loading } from './ui/Loading';

function Scene() {
  const mode = useStore(s => s.mode);
  switch (mode) {
    case 'lab': return <PlanetLabScene />;
    case 'phases': return <MoonEarthScene variant="phases" />;
    case 'eclipse': return <MoonEarthScene variant="eclipse" />;
    case 'magnetosphere': return <MagnetosphereScene />;
    case 'seasons': return <SeasonsScene />;
    default: return <SolarSystemScene />;
  }
}

export default function App() {
  const mode = useStore(s => s.mode); const focus = useStore(s => s.focus); const setHover = useStore(s => s.setHover);
  useEffect(() => { focus(null); setHover(null); document.body.style.cursor = 'auto'; }, [mode, focus, setHover]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const s = useStore.getState();
      if (e.key === ' ') { e.preventDefault(); if (s.mode === 'phases') s.setPhasePlaying(!s.phasePlaying); else s.setPaused(!s.paused); }
      if (e.key === 'Escape') s.focus(null);
      if (e.key === 'o') s.toggle('showOrbits'); if (e.key === 'l') s.toggle('showLabels');
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#02040a] text-white overflow-hidden select-none" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
        camera={{ position: [0, 70, 190], fov: 45, near: 0.05, far: 120000 }}
        onPointerMissed={() => { /* keep selection */ }}
        className="!absolute inset-0"
      >
        <color attach="background" args={['#02040a']} />
        <SimClock />
        <Suspense fallback={null}>
          <Scene key={mode} />
        </Suspense>
        {/* Kept outside Suspense: recreating the EffectComposer every time a
            scene suspends for textures left the WebGL framebuffer black on
            some GPUs after switching scenes. */}
        <Effects />
      </Canvas>
      <div className="pointer-events-none absolute inset-0">
        <TopBar />
        <LeftPanel />
        <LeftOpenTab />
        <RightPanel />
        <RightOpenTab />
        <MobileModeBar />
        {mode === 'quiz' && <Quiz />}
        <ModeHint />
        <Welcome />
      </div>
      <Loading />
    </div>
  );
}

function ModeHint() {
  const mode = useStore(s => s.mode); const hover = useStore(s => s.hoverId);
  const text = mode === 'system' ? 'Planets are placed from real NASA/JPL orbital elements for the simulation date. Distances compressed for visibility – toggle "True distances" to feel the emptiness of space.'
    : mode === 'lab' ? 'Orbit the planet, click its moons, slice it open with the interior cutaway.'
    : mode === 'phases' ? 'Drag to orbit the Earth–Moon system. The dark part of the Moon is its night side, not Earth’s shadow.'
    : mode === 'eclipse' ? 'True Earth–Moon scale: the Moon’s umbra barely reaches Earth. Switch to the ground view for totality.'
    : mode === 'magnetosphere' ? 'Earth is 2 units wide here; the magnetosphere extends ~10 Earth radii sunward and hundreds down-tail.'
    : mode === 'seasons' ? 'Earth’s axis keeps pointing the same way as it orbits – that is the whole secret of the seasons.' : '';
  if (!text || mode === 'quiz') return null;
  return (
    <div className="absolute bottom-14 lg:bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[min(680px,calc(100vw-24px))] rounded-full border border-white/10 bg-black/50 backdrop-blur px-4 py-1.5 text-center text-[11px] text-white/60 whitespace-nowrap overflow-hidden text-ellipsis">
      {hover ? <span className="text-cyan-200">Click to inspect {getBody(hover)?.name ?? hover}</span> : text}
    </div>
  );
}

function Welcome() {
  const step = useStore(s => s.tourStep); const setStep = useStore(s => s.setTourStep); const setMode = useStore(s => s.setMode); const setPhaseTrueScale = useStore(s => s.setPhaseTrueScale);
  if (step !== 0) return null;
  const go = (m: Parameters<typeof setMode>[0]) => { setStep(1); setMode(m); if (m === 'eclipse') setPhaseTrueScale(true); };
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto custom-scroll rounded-2xl border border-white/10 bg-[#050a16]/90 backdrop-blur-xl shadow-2xl p-6 md:p-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-300/80">Welcome aboard</div>
        <h1 className="text-3xl md:text-4xl font-black tracking-wide text-white mt-1">X SOLAR <span className="text-white/40 font-light">Command Center</span></h1>
        <p className="text-white/70 mt-3 text-[14px] leading-relaxed">An interactive, physically-grounded 3D model of the Solar System for schools, colleges and researchers. Planets sit where they really are today (NASA/JPL orbital elements), the Sun boils with procedural convection, eclipses are computed from true shadow geometry, and every world has a dossier you can question.</p>
        <div className="grid sm:grid-cols-3 gap-2 mt-5">
          {[['☀ Solar System', 'Fly to any planet or moon. Toggle orbits, true distances and time speed.', 'system'], ['🌙 Moon Phases', 'Scrub a lunar month in 3D and see the phase as viewed from Earth.', 'phases'], ['🌑 Eclipses', 'Umbra, penumbra, Blood Moon and the ring of fire – at true scale.', 'eclipse'], ['🧲 Solar Wind', 'Watch Earth’s magnetic shield deflect the wind and light auroras.', 'magnetosphere'], ['🪐 Planet Lab', 'A department for each planet: moons, atmosphere, interior cutaway.', 'lab'], ['🍂 Seasons', 'Axial tilt, solstices and day length at any latitude.', 'seasons']].map(([t, d, m]) => (
            <button key={t} onClick={() => go(m as Parameters<typeof setMode>[0])} className="text-left rounded-xl border border-white/10 bg-white/[0.04] hover:bg-cyan-400/10 hover:border-cyan-300/40 p-3 transition">
              <div className="text-[13px] font-semibold text-white">{t}</div><div className="text-[11px] text-white/55 leading-snug mt-0.5">{d}</div>
            </button>))}
        </div>
        <div className="flex items-center justify-between mt-5 flex-wrap gap-2">
          <div className="text-[11px] text-white/40">Tip: drag to orbit · scroll to zoom · click a body · <kbd className="px-1 rounded bg-white/10">Space</kbd> pauses time · <kbd className="px-1 rounded bg-white/10">Esc</kbd> resets the view</div>
          <button onClick={() => setStep(1)} className="rounded-xl bg-cyan-400/25 border border-cyan-300/60 px-5 py-2 text-[14px] font-semibold text-white hover:bg-cyan-400/40 shadow-[0_0_20px_rgba(34,211,238,0.35)]">Start exploring →</button>
        </div>
      </div>
    </div>
  );
}
