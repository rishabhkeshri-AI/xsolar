import { useEffect, useState } from 'react';
import { useStore, MODES } from '../store';
import { sim, simDate, setSimNow, SPEED_PRESETS, formatSpeed } from '../lib/sim';
import { formatDate } from '../lib/orbits';

export function TopBar() {
  const mode = useStore(s => s.mode); const setMode = useStore(s => s.setMode);
  const paused = useStore(s => s.paused); const setPaused = useStore(s => s.setPaused);
  const speed = useStore(s => s.speed); const setSpeed = useStore(s => s.setSpeed);
  const leftOpen = useStore(s => s.leftOpen); const rightOpen = useStore(s => s.rightOpen); const setLeftOpen = useStore(s => s.setLeftOpen); const setRightOpen = useStore(s => s.setRightOpen);
  const setPhaseTrueScale = useStore(s => s.setPhaseTrueScale);
  const [date, setDate] = useState(() => formatDate(simDate()));
  const [fs, setFs] = useState(false);
  useEffect(() => { const t = setInterval(() => setDate(formatDate(simDate())), 250); return () => clearInterval(t); }, []);
  useEffect(() => { const h = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []);
  const showTime = mode === 'system' || mode === 'lab';
  const idx = SPEED_PRESETS.findIndex(p => Math.abs(p.value - speed) < 1e-9);
  const step = (d: number) => { const i = idx < 0 ? 3 : idx; const n = Math.min(SPEED_PRESETS.length - 1, Math.max(0, i + d)); setSpeed(SPEED_PRESETS[n].value); };
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  return (
    <header className="pointer-events-auto absolute top-0 left-0 right-0 z-30 flex items-stretch gap-2 px-3 py-2">
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/55 backdrop-blur-md px-3 py-1.5 shadow-lg">
        <button onClick={() => setLeftOpen(!leftOpen)} className="md:hidden text-white/80 text-lg" title="Command center">☰</button>
        <div className="flex items-center gap-2">
          <div className="relative w-7 h-7 rounded-full bg-gradient-to-br from-amber-200 via-orange-400 to-red-600 shadow-[0_0_18px_rgba(251,146,60,0.8)]"><div className="absolute inset-0 rounded-full animate-pulse bg-amber-300/30" /></div>
          <div className="leading-none">
            <div className="font-black tracking-[0.25em] text-[15px] text-white">X SOLAR</div>
            <div className="font-mono text-[8px] tracking-[0.3em] text-cyan-300/80 uppercase">Command Center</div>
          </div>
        </div>
      </div>
      <nav className="hidden lg:flex items-center gap-1 rounded-xl border border-white/10 bg-black/55 backdrop-blur-md px-1.5 shadow-lg overflow-x-auto">
        {MODES.map(m => (
          <button key={m.id} onClick={() => { setMode(m.id); if (m.id === 'eclipse') setPhaseTrueScale(true); if (m.id === 'phases') setPhaseTrueScale(false); }} title={m.blurb}
            className={`px-3 py-1.5 rounded-lg text-[12px] whitespace-nowrap transition-all ${mode === m.id ? 'bg-cyan-400/20 text-white border border-cyan-300/60 shadow-[0_0_14px_rgba(34,211,238,0.35)]' : 'text-white/70 hover:text-white hover:bg-white/10 border border-transparent'}`}>
            <span className="mr-1.5">{m.icon}</span>{m.label}
          </button>
        ))}
      </nav>
      <div className="flex-1" />
      {showTime && (
        <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-black/55 backdrop-blur-md px-3 py-1 shadow-lg">
          <div className="leading-tight">
            <div className="font-mono text-[11px] text-cyan-100 whitespace-nowrap">{date}</div>
            <div className="font-mono text-[9px] text-white/45 uppercase tracking-wider">Simulation time · {paused ? 'paused' : formatSpeed(speed)}</div>
          </div>
          <div className="flex items-center gap-1 ml-1">
            <button onClick={() => step(-1)} className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 text-white/80" title="Slower">«</button>
            <button onClick={() => setPaused(!paused)} className="w-8 h-7 rounded-md bg-cyan-400/20 hover:bg-cyan-400/35 text-white border border-cyan-300/40" title="Play / pause">{paused ? '▶' : '❚❚'}</button>
            <button onClick={() => step(1)} className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 text-white/80" title="Faster">»</button>
            <button onClick={() => { setSimNow(); sim.paused = paused; }} className="px-2 h-7 rounded-md bg-white/5 hover:bg-white/15 text-[11px] text-white/80" title="Jump to the current real date">Now</button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/55 backdrop-blur-md px-1.5 shadow-lg">
        <button onClick={toggleFs} className="w-8 h-8 rounded-md hover:bg-white/10 text-white/80" title="Fullscreen">{fs ? '⤡' : '⛶'}</button>
        <button onClick={() => setRightOpen(!rightOpen)} className="w-8 h-8 rounded-md hover:bg-white/10 text-white/80" title="Info panel">ⓘ</button>
      </div>
    </header>
  );
}

export function MobileModeBar() {
  const mode = useStore(s => s.mode); const setMode = useStore(s => s.setMode); const setPhaseTrueScale = useStore(s => s.setPhaseTrueScale);
  return (
    <div className="lg:hidden pointer-events-auto absolute bottom-2 left-2 right-2 z-30 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/60 backdrop-blur-md p-1.5">
      {MODES.map(m => (
        <button key={m.id} onClick={() => { setMode(m.id); if (m.id === 'eclipse') setPhaseTrueScale(true); if (m.id === 'phases') setPhaseTrueScale(false); }} className={`px-2.5 py-1.5 rounded-lg text-[11px] whitespace-nowrap ${mode === m.id ? 'bg-cyan-400/25 text-white' : 'text-white/70'}`}>{m.icon} {m.label}</button>
      ))}
    </div>
  );
}
