import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';

export function Loading() {
  const { active, progress } = useProgress();
  const [hidden, setHidden] = useState(false);
  const [everActive, setEverActive] = useState(false);
  useEffect(() => { if (active) setEverActive(true); }, [active]);
  useEffect(() => {
    if (!active && (progress >= 100 || everActive)) { const t = setTimeout(() => setHidden(true), 700); return () => clearTimeout(t); }
    const fallback = setTimeout(() => setHidden(true), 8000); return () => clearTimeout(fallback);
  }, [active, progress, everActive]);
  if (hidden) return null;
  return (
    <div className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#02040a] transition-opacity duration-700 ${!active && everActive ? 'opacity-0' : 'opacity-100'}`}>
      <div className="relative w-28 h-28 mb-8">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-200 via-orange-400 to-red-600 shadow-[0_0_80px_30px_rgba(251,146,60,0.45)] animate-pulse" />
        <div className="absolute -inset-6 rounded-full border border-cyan-300/30 animate-[spin_6s_linear_infinite]"><div className="absolute -top-1 left-1/2 w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" /></div>
        <div className="absolute -inset-12 rounded-full border border-white/10 animate-[spin_11s_linear_infinite_reverse]"><div className="absolute top-1/2 -right-1 w-2 h-2 rounded-full bg-orange-300" /></div>
      </div>
      <div className="font-black tracking-[0.4em] text-2xl text-white">X SOLAR</div>
      <div className="font-mono text-[10px] tracking-[0.35em] text-cyan-300/80 uppercase mt-1">Initialising command center</div>
      <div className="w-64 h-1.5 mt-6 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-300" style={{ width: `${Math.max(5, progress)}%` }} /></div>
      <div className="font-mono text-[11px] text-white/50 mt-2">Loading planetary textures · {progress.toFixed(0)}%</div>
    </div>
  );
}
