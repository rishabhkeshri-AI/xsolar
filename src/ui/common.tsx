import type { ReactNode } from 'react';

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/80">{title}</div>
        {right}
      </div>
      {children}
    </div>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <button onClick={() => onChange(!value)} className="w-full flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-white/5 transition text-left group">
      <div>
        <div className="text-[13px] text-white/90">{label}</div>
        {hint && <div className="text-[10px] text-white/40 leading-tight">{hint}</div>}
      </div>
      <div className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${value ? 'bg-cyan-400/80' : 'bg-white/15'}`}>
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? 'left-[18px]' : 'left-0.5'}`} />
      </div>
    </button>
  );
}

export function Slider({ label, value, min, max, step = 0.01, onChange, format, onPointerDown }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; onPointerDown?: () => void }) {
  return (
    <div className="px-2 py-1.5">
      <div className="flex justify-between text-[12px] mb-1"><span className="text-white/80">{label}</span><span className="font-mono text-cyan-200">{format ? format(value) : value.toFixed(2)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))} onPointerDown={onPointerDown} className="w-full accent-cyan-400 h-1.5 cursor-pointer" />
    </div>
  );
}

export function Btn({ children, onClick, active, className = '', small }: { children: ReactNode; onClick?: () => void; active?: boolean; className?: string; small?: boolean }) {
  return (
    <button onClick={onClick} className={`rounded-lg border transition-all ${small ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-[12px]'} ${active ? 'bg-cyan-400/20 border-cyan-300/70 text-white shadow-[0_0_12px_rgba(34,211,238,0.35)]' : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:border-white/25'} ${className}`}>
      {children}
    </button>
  );
}

export function Stat({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="bg-white/[0.04] border border-white/[0.06] rounded-lg px-2.5 py-2">
      <div className="text-[9px] font-mono uppercase tracking-wider text-white/40">{k}</div>
      <div className="text-[12px] text-white/90 leading-snug">{v}</div>
    </div>
  );
}
