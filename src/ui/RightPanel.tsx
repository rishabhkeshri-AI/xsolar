import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, type Mode } from '../store';
import { getBody, getPlanet, isPlanet, type PlanetData, type MoonData } from '../data/bodies';
import { ask, SUGGESTIONS, type Answer } from '../lib/ask';
import { askAdvanced, isAdvancedConfigured, type ChatMessage } from '../lib/advancedAsk';
import { Section, Stat, Btn } from './common';
import { usePhaseSim } from './hooks';
import { PhaseInset } from '../scenes/MoonEarthScene';
import { subsolarLat, dayLength } from '../scenes/SeasonsScene';

const fmt = (n: number, d = 0) => n.toLocaleString(undefined, { maximumFractionDigits: d });

/** Minimal safe rich-text rendering for AI answers: escape HTML first, then
 *  restore **bold** and [text](https://…) markdown links as real elements. */
function richHtml(text: string) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-cyan-300 underline decoration-cyan-300/40 hover:text-cyan-200">$1</a>');
}
function RichText({ text }: { text: string }) {
  return <div dangerouslySetInnerHTML={{ __html: richHtml(text) }} />;
}

function AskBox({ ctxId }: { ctxId: string | null }) {
  const [q, setQ] = useState(''); const [a, setA] = useState<Answer | null>(null);
  const [engine, setEngine] = useState<'local' | 'advanced'>('local');
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false); const [aiError, setAiError] = useState<string | null>(null);
  const [deep, setDeep] = useState(true); const [elapsed, setElapsed] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const select = useStore(s => s.select); const focus = useStore(s => s.focus); const setMode = useStore(s => s.setMode); const setPhaseTrueScale = useStore(s => s.setPhaseTrueScale);
  const currentMode = useStore(s => s.mode);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy, engine]);
  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const t = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const submitLocal = (text: string) => { setQ(text); setA(ask(text, ctxId)); };
  const submitAdvanced = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    setQ(''); setAiError(null);
    const history = msgs;
    setMsgs(m => [...m, { role: 'user', content: question }]);
    setBusy(true);
    try {
      const answer = await askAdvanced(question, ctxId, currentMode, history, deep);
      setMsgs(m => [...m, { role: 'assistant', content: answer.text, sources: answer.sources.length ? answer.sources : undefined, usedWeb: answer.usedWeb }]);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Advanced AI request failed. Please try again.');
    } finally { setBusy(false); }
  };
  const submit = (text: string) => { if (engine === 'local') submitLocal(text); else void submitAdvanced(text); };
  const suggestions = useMemo(() => SUGGESTIONS.slice().sort(() => Math.random() - 0.5).slice(0, 4), [ctxId]); // eslint-disable-line react-hooks/exhaustive-deps
  const advanced = engine === 'advanced';
  return (
    <Section title={advanced ? 'Ask Advanced AI' : 'Ask X Solar'}>
      {/* Engine switcher: built-in instant answers, or Advanced AI via OpenRouter (one owner key for all visitors) */}
      <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-1 mb-2">
        <button onClick={() => setEngine('local')} className={`flex-1 rounded-lg px-2 py-1.5 text-[12px] font-semibold transition ${!advanced ? 'bg-cyan-400/25 text-white border border-cyan-300/50' : 'text-white/55 hover:text-white border border-transparent'}`}>Ask X Solar</button>
        <button onClick={() => setEngine('advanced')} className={`flex-1 rounded-lg px-2 py-1.5 text-[12px] font-semibold transition ${advanced ? 'bg-fuchsia-500/30 text-white border border-fuchsia-300/60' : 'text-white/55 hover:text-white border border-transparent'}`}>Ask Advanced AI</button>
      </div>
      {advanced && !isAdvancedConfigured() && (
        <div className="mb-2 rounded-lg border border-amber-300/40 bg-amber-400/10 px-2.5 py-2 text-[11px] text-amber-100">Advanced AI is not configured on this deployment yet — the owner needs to add the OpenRouter key (see .env.example). The built-in “Ask X Solar” works now.</div>
      )}
      {advanced && (
        <button onClick={() => setDeep(d => !d)} disabled={busy} className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 mb-2 text-left transition disabled:opacity-50 ${deep ? 'border-fuchsia-300/50 bg-fuchsia-500/15' : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'}`}>
          <span className="text-[11px] text-white/85">🌐 <b>Deep research</b> <span className="text-white/50">— search the web first, then answer with sources</span></span>
          <span className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${deep ? 'bg-fuchsia-400/80' : 'bg-white/15'}`}><span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${deep ? 'left-[18px]' : 'left-0.5'}`} /></span>
        </button>
      )}
      <div className="flex flex-wrap gap-1 mb-2">{suggestions.map(s => <button key={s} onClick={() => submit(s)} className="text-[10px] px-2 py-1 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10">{s}</button>)}</div>
      {advanced && msgs.length > 0 && (
        <div ref={scrollRef} className="max-h-64 overflow-y-auto custom-scroll space-y-2 mb-2 pr-1">
          {msgs.map((m, i) => (
            <div key={i} className={`rounded-xl px-3 py-2 text-[12px] leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'ml-8 bg-fuchsia-500/20 border border-fuchsia-300/30 text-fuchsia-50' : 'mr-8 bg-white/[0.06] border border-white/10 text-white/85'}`}>
              {m.role === 'assistant' ? <RichText text={m.content} /> : m.content}
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-white/10">
                  <div className="font-mono text-[9px] uppercase tracking-widest text-fuchsia-300/80 mb-1">🌐 Web sources{m.usedWeb ? ' (deep research)' : ''}</div>
                  {m.sources.slice(0, 6).map((s, j) => (
                    <a key={j} href={s.url} target="_blank" rel="noopener noreferrer" className="block text-[11px] text-cyan-300/90 hover:text-cyan-200 underline decoration-cyan-300/30 truncate">{j + 1}. {s.title}</a>
                  ))}
                </div>
              )}
            </div>
          ))}
          {busy && <div className="mr-8 rounded-xl px-3 py-2 text-[12px] text-white/60 border border-white/10 bg-white/[0.04] animate-pulse">{deep ? `🌐 Deep research in progress — searching the web and reading sources… ${elapsed}s` : `Advanced AI is thinking… ${elapsed}s`}</div>}
        </div>
      )}
      <form onSubmit={e => { e.preventDefault(); submit(q); }} className="flex gap-1">
        <input value={q} onChange={e => setQ(e.target.value)} disabled={busy} placeholder={advanced ? 'Ask Advanced AI anything…' : ctxId ? `Ask about ${getBody(ctxId)?.name ?? 'this'}…` : 'Ask a question…'} className="flex-1 min-w-0 rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-[13px] text-white placeholder:text-white/35 focus:outline-none focus:border-fuchsia-300/60 disabled:opacity-50" />
        <button type="submit" disabled={busy} className={`px-3 text-[13px] text-white border disabled:opacity-50 ${advanced ? 'rounded-lg bg-fuchsia-500/30 border-fuchsia-300/50 hover:bg-fuchsia-500/45' : 'rounded-lg bg-cyan-400/25 border border-cyan-300/50 hover:bg-cyan-400/40'}`}>{advanced ? (busy ? '…' : 'Ask AI') : 'Ask'}</button>
      </form>
      {advanced && msgs.length > 0 && !busy && <button onClick={() => { setMsgs([]); setAiError(null); }} className="mt-1.5 text-[10px] text-white/40 hover:text-white">Clear Advanced AI chat</button>}
      {advanced && aiError && (
        <div className="mt-2 rounded-xl border border-rose-300/30 bg-rose-400/10 p-3 text-[12px] text-rose-100">{aiError}</div>
      )}
      {!advanced && a && (
        <div className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] p-3">
          <div className="text-[13px] font-semibold text-cyan-100">{a.title}</div>
          <div className="text-[12px] text-white/80 leading-relaxed whitespace-pre-line mt-1">{a.text}</div>
          <div className="flex gap-1 mt-2 flex-wrap">
            {a.bodyId && <Btn small onClick={() => { select(a.bodyId!); focus(a.bodyId!); }}>Show {getBody(a.bodyId)?.name}</Btn>}
            {a.mode && <Btn small onClick={() => { setMode(a.mode as Mode); if (a.mode === 'eclipse') setPhaseTrueScale(true); }}>Open {a.mode} lab →</Btn>}
          </div>
        </div>
      )}
    </Section>
  );
}

function PlanetDossier({ b }: { b: PlanetData }) {
  const [tab, setTab] = useState<'overview' | 'data' | 'moons' | 'interior' | 'missions'>('overview');
  const s = useStore();
  useEffect(() => { setTab('overview'); }, [b.id]);
  type Tab = 'overview' | 'data' | 'moons' | 'interior' | 'missions';
  const tabs: Tab[] = ['overview', 'data', ...(b.moons.length ? (['moons'] as Tab[]) : []), 'interior', 'missions'];
  const yrs = b.yearDays / 365.25;
  return (
    <>
      <div className="flex gap-1 mb-3 flex-wrap">{tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`px-2.5 py-1 rounded-md text-[11px] capitalize border ${tab === t ? 'bg-cyan-400/20 border-cyan-300/60 text-white' : 'border-white/10 text-white/60 hover:text-white'}`}>{t}</button>)}</div>
      {tab === 'overview' && (
        <div>
          <p className="text-[12.5px] text-white/80 leading-relaxed">{b.description}</p>
          <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-cyan-300/70 mb-1">Did you know?</div>
          <ul className="space-y-1.5">{b.facts.map(f => <li key={f} className="text-[12px] text-white/75 leading-snug pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-cyan-300">{f}</li>)}</ul>
        </div>
      )}
      {tab === 'data' && (
        <div className="grid grid-cols-2 gap-1.5">
          <Stat k="Radius" v={`${fmt(b.radiusKm)} km`} />
          <Stat k="Mass" v={b.mass} />
          <Stat k="Gravity" v={`${b.gravity} m/s² (${(b.gravity / 9.81).toFixed(2)} g)`} />
          <Stat k="Rotation (day)" v={Math.abs(b.dayHours) < 48 ? `${Math.abs(b.dayHours).toFixed(2)} h${b.dayHours < 0 ? ' (retrograde)' : ''}` : `${(Math.abs(b.dayHours) / 24).toFixed(1)} days${b.dayHours < 0 ? ' (retro)' : ''}`} />
          {b.id !== 'sun' && <Stat k="Orbital period (year)" v={yrs > 1.5 ? `${yrs.toFixed(1)} years` : `${fmt(b.yearDays, 1)} days`} />}
          {b.id !== 'sun' && <Stat k="Distance from Sun" v={`${b.distanceAU} AU · ${fmt(b.distanceAU * 149.6)} M km`} />}
          {b.id !== 'sun' && <Stat k="Eccentricity" v={b.eccentricity} />}
          <Stat k="Axial tilt" v={`${b.tilt}°`} />
          <Stat k="Mean temperature" v={`${fmt(b.tempC)} °C`} />
          <Stat k="Moons" v={b.moonCount} />
          <div className="col-span-2"><Stat k="Temperature range" v={b.tempNote} /></div>
          <div className="col-span-2"><Stat k="Atmosphere" v={b.atmosphere} /></div>
          {b.rings && <div className="col-span-2"><Stat k="Rings" v={b.id === 'saturn' ? 'Bright, broad water-ice rings (D–E), 280,000 km wide' : 'Faint, dark rings'} /></div>}
        </div>
      )}
      {tab === 'moons' && (
        <div>
          <div className="text-[12px] text-white/70 mb-2">{b.moonCount} confirmed moons. Click one to fly there:</div>
          <div className="space-y-1.5">{b.moons.map(m => (
            <button key={m.id} onClick={() => { s.select(m.id); s.focus(m.id); }} className="w-full text-left rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10 px-2.5 py-1.5">
              <div className="flex justify-between items-baseline"><span className="text-[13px] text-white">{m.name}</span><span className="font-mono text-[10px] text-white/45">r = {fmt(m.radiusKm)} km · {m.periodDays < 1 ? `${fmt(m.periodDays * 24, 1)} h` : `${fmt(m.periodDays, 1)} d`}</span></div>
              <div className="text-[11px] text-white/55 leading-snug line-clamp-2">{m.description}</div>
            </button>))}
          </div>
          {b.namedMoons && <div className="mt-3 text-[11px] text-white/55 leading-relaxed"><span className="text-cyan-300/80 font-mono uppercase text-[10px] tracking-wider">All named moons · </span>{b.namedMoons}</div>}
        </div>
      )}
      {tab === 'interior' && (
        <div>
          <div className="space-y-2">{b.interior.map((l, i) => (
            <div key={l.name} className="flex gap-2 items-start">
              <div className="w-3 h-3 rounded-full mt-1 shrink-0 border border-white/20" style={{ background: l.color }} />
              <div><div className="text-[12.5px] text-white">{l.name} <span className="font-mono text-[10px] text-white/40">{i === 0 ? '0' : (b.interior[i - 1].fraction * 100).toFixed(0)}–{(l.fraction * 100).toFixed(0)}% of radius</span></div><div className="text-[11.5px] text-white/60 leading-snug">{l.desc}</div></div>
            </div>))}
          </div>
          <div className="mt-3 h-4 rounded-full overflow-hidden flex border border-white/10">{b.interior.map((l, i) => <div key={l.name} style={{ width: `${((l.fraction - (i ? b.interior[i - 1].fraction : 0)) * 100).toFixed(1)}%`, background: l.color }} title={l.name} />)}</div>
          {b.id !== 'sun' && <Btn className="mt-3" onClick={() => { s.setMode('lab'); s.setLabPlanet(b.id); s.setLabCutaway(true); }}>Open 3D cutaway in Planet Lab →</Btn>}
        </div>
      )}
      {tab === 'missions' && <ul className="space-y-1.5">{b.missions.map(m => <li key={m} className="text-[12px] text-white/80 pl-3 relative before:content-['🛰'] before:absolute before:left-0 before:text-[9px] before:top-[3px]">&nbsp;&nbsp;{m}</li>)}</ul>}
    </>
  );
}

function MoonDossier({ m }: { m: MoonData }) {
  const parent = getPlanet(m.parent)!; const s = useStore();
  return (
    <div>
      <p className="text-[12.5px] text-white/80 leading-relaxed">{m.description}</p>
      <div className="grid grid-cols-2 gap-1.5 mt-3">
        <Stat k="Mean radius" v={`${fmt(m.radiusKm)} km`} />
        <Stat k="Orbit radius" v={`${fmt(m.distanceKm)} km`} />
        <Stat k="Orbital period" v={m.periodDays < 1 ? `${fmt(m.periodDays * 24, 1)} hours` : `${fmt(m.periodDays, 2)} days`} />
        <Stat k="Discovered" v={m.discovered} />
        <Stat k="Parent" v={parent.name} />
        <Stat k="Compared to our Moon" v={`${(m.radiusKm / 1737.4 * 100).toFixed(0)}% radius`} />
      </div>
      <ul className="space-y-1.5 mt-3">{m.facts.map(f => <li key={f} className="text-[12px] text-white/75 leading-snug pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-cyan-300">{f}</li>)}</ul>
      <div className="flex gap-1 mt-3"><Btn small onClick={() => { s.select(parent.id); s.focus(parent.id); }}>← {parent.name}</Btn><Btn small onClick={() => { s.setMode('lab'); s.setLabPlanet(parent.id); }}>Open {parent.name} lab</Btn></div>
    </div>
  );
}

function BodyPanel() {
  const selectedId = useStore(s => s.selectedId); const focus = useStore(s => s.focus); const mode = useStore(s => s.mode); const setMode = useStore(s => s.setMode); const setLabPlanet = useStore(s => s.setLabPlanet);
  const b = selectedId ? getBody(selectedId) : undefined;
  if (!b) return <div className="text-[12px] text-white/60">Click on any planet, moon or the Sun to open its dossier.</div>;
  const planet = isPlanet(b) ? b : getPlanet(b.parent)!;
  return (
    <div>
      <div className="flex items-start gap-3 mb-3">
        <div className="w-11 h-11 rounded-full shrink-0 shadow-lg" style={{ background: `radial-gradient(circle at 35% 35%, #ffffffaa 0%, ${isPlanet(b) ? b.color : b.color} 40%, #000 100%)` }} />
        <div className="min-w-0">
          <div className="text-[18px] font-bold text-white leading-tight">{b.name}</div>
          <div className="text-[11px] text-cyan-200/80 leading-snug">{isPlanet(b) ? b.tagline : `Moon of ${planet.name} · discovered ${b.discovered}`}</div>
        </div>
      </div>
      <div className="flex gap-1 mb-3 flex-wrap">
        <Btn small onClick={() => focus(b.id)}>🎯 Focus camera</Btn>
        {mode !== 'lab' && <Btn small onClick={() => { setMode('lab'); setLabPlanet(planet.id); }}>🔬 {planet.name} lab</Btn>}
        {isPlanet(b) && b.id === 'earth' && <Btn small onClick={() => setMode('magnetosphere')}>🧲 Magnetic field</Btn>}
        {b.id === 'moon' && <Btn small onClick={() => setMode('phases')}>🌙 Phases</Btn>}
      </div>
      {isPlanet(b) ? <PlanetDossier b={b} /> : <MoonDossier m={b} />}
    </div>
  );
}

const KIND_TEXT: Record<string, string> = { none: 'No eclipse', penumbral: 'Penumbral lunar eclipse – subtle dimming', partial: 'Partial eclipse', total: 'TOTAL eclipse', annular: 'ANNULAR eclipse – ring of fire' };

function PhasePanel() {
  const live = usePhaseSim(); const s = useStore();
  const waxing = live.age < 29.53 / 2;
  return (
    <div>
      <div className="flex gap-3 items-start">
        <PhaseInset size={150} />
        <div className="flex-1 min-w-0">
          <div className="text-[18px] font-bold text-white leading-tight">{live.name}</div>
          <div className="font-mono text-[11px] text-cyan-200 mt-1">{(live.illum * 100).toFixed(0)}% illuminated</div>
          <div className="font-mono text-[11px] text-white/60">Age {live.age.toFixed(1)} days</div>
          <div className="font-mono text-[11px] text-white/60">{waxing ? 'Waxing – lit side grows' : 'Waning – lit side shrinks'}</div>
          <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-cyan-300" style={{ width: `${live.illum * 100}%` }} /></div>
        </div>
      </div>
      {(live.solar !== 'none' || live.lunar !== 'none') && (
        <div className="mt-3 rounded-lg border border-amber-300/40 bg-amber-400/10 px-3 py-2 text-[12px] text-amber-100">
          ⚠ Alignment! {live.solar !== 'none' ? `${KIND_TEXT[live.solar]} – the Moon's shadow is touching Earth.` : ''}{live.lunar !== 'none' ? `${KIND_TEXT[live.lunar]} – the Moon is inside Earth's shadow.` : ''}
        </div>
      )}
      <Section title="What you are seeing">
        <p className="text-[12px] text-white/75 leading-relaxed">Half of the Moon is always lit by the Sun (the <b className="text-white">terminator</b> is the line between day and night on the Moon). As the Moon orbits Earth in 29.5 days we see different amounts of the lit half. The dark part is the Moon's own night side – <b className="text-white">not</b> Earth's shadow.</p>
        <ul className="mt-2 space-y-1 text-[12px] text-white/70">
          <li>• <b className="text-white/90">New Moon</b>: Moon between Earth and Sun – lit side faces away.</li>
          <li>• <b className="text-white/90">First Quarter</b>: 90° along its orbit – right half lit (northern hemisphere).</li>
          <li>• <b className="text-white/90">Full Moon</b>: Earth between Sun and Moon – fully lit face.</li>
          <li>• <b className="text-white/90">Third Quarter</b>: left half lit; rises around midnight.</li>
        </ul>
      </Section>
      <Section title="Why no eclipse every month?">
        <p className="text-[12px] text-white/75 leading-relaxed">The Moon's orbit is tilted {s.showInclination ? '5.1°' : '(switch inclination on!)'} to the ecliptic. Only when New or Full Moon happens near the <span className="text-pink-300">line of nodes</span> do the shadows line up. Rotate the nodes with the slider and watch the eclipse warning appear.</p>
      </Section>
      <Section title="Tidal locking">
        <p className="text-[12px] text-white/75 leading-relaxed">Watch the Moon's near side: the same face always points at Earth because its rotation period equals its orbital period (27.3 days). The far side still gets sunlight – there is no permanently dark side.</p>
      </Section>
    </div>
  );
}

function EclipsePanel() {
  const live = usePhaseSim(); const s = useStore(); const solar = s.eclipseType === 'solar';
  const status = solar ? live.solar : live.lunar;
  return (
    <div>
      <div className="text-[18px] font-bold text-white">{solar ? 'Solar eclipse' : 'Lunar eclipse'}</div>
      <div className={`mt-2 rounded-lg border px-3 py-2 text-[13px] font-semibold ${status === 'none' ? 'border-white/10 bg-white/5 text-white/60' : status === 'total' || status === 'annular' ? 'border-amber-300/60 bg-amber-400/15 text-amber-100' : 'border-cyan-300/40 bg-cyan-400/10 text-cyan-100'}`}>{KIND_TEXT[status]}</div>
      <div className="grid grid-cols-2 gap-1.5 mt-2">
        <Stat k="Moon distance" v={`${fmt(live.moonDistKm)} km`} />
        <Stat k="Moon's apparent size" v={`${(2 * Math.atan(1737.4 / live.moonDistKm) * 180 / Math.PI * 60).toFixed(1)}′ (Sun ≈ 32.0′)`} />
        <Stat k="Time from exact alignment" v={`${(live.offset * 24).toFixed(1)} h`} />
        <Stat k="Moon ecliptic latitude" v={`${(5.145 * Math.sin(s.eclipseLat * 20 * Math.PI / 180)).toFixed(2)}°`} />
      </div>
      <div className="flex gap-3 items-start mt-3">
        {!solar && <PhaseInset size={120} />}
        <div className="flex-1">
          {solar ? (
            <p className="text-[12px] text-white/75 leading-relaxed">At <b className="text-white">New Moon</b> the Moon can pass in front of the Sun. Its dark <b className="text-white">umbra</b> (black cone) touches Earth along a narrow path where observers see totality and the pearly corona. The wider <b className="text-white">penumbra</b> (yellow) gives a partial eclipse. When the Moon is near apogee its umbra ends before reaching Earth (blue <b className="text-white">antumbra</b>) and a ring of Sun stays visible – an <b className="text-white">annular</b> eclipse. Move the distance slider and switch to the ground view to compare.</p>
          ) : (
            <p className="text-[12px] text-white/75 leading-relaxed">At <b className="text-white">Full Moon</b> the Moon can drift into Earth's shadow. In the penumbra it dims slightly; in the umbra it turns a deep <b className="text-red-300">copper red</b> because Earth's atmosphere bends red sunlight into the shadow – every sunrise and sunset on Earth projected onto the Moon. Totality can last over 100 minutes and is visible from the entire night side of Earth.</p>
          )}
        </div>
      </div>
      <Section title="Try this">
        <ul className="text-[12px] text-white/70 space-y-1">
          <li>• Press <b className="text-white/90">Animate passage</b> to watch the shadow sweep across.</li>
          <li>• Change the <b className="text-white/90">node offset</b>: a small latitude turns a total eclipse into a partial one, then none.</li>
          {solar && <li>• Set the Moon to apogee and look from the ground: annular "ring of fire".</li>}
          {!solar && <li>• Use the Top-down view to see the Moon slide through the two shadow cones.</li>}
        </ul>
      </Section>
      <Section title="Key numbers">
        <ul className="text-[12px] text-white/70 space-y-1">
          <li>• Longest possible totality: 7 min 32 s (solar) · ~106 min (lunar).</li>
          <li>• Path of totality: 100–270 km wide, sweeping at &gt;1,700 km/h.</li>
          <li>• Eclipses repeat every 18 years 11 days 8 hours – the Saros cycle.</li>
          <li>• 2–5 solar and up to 3 lunar eclipses occur each year somewhere on Earth.</li>
        </ul>
      </Section>
    </div>
  );
}

function MagnetoPanel() {
  const storm = useStore(s => s.storm);
  return (
    <div>
      <div className="text-[18px] font-bold text-white">Solar wind & Earth's magnetosphere</div>
      <div className={`mt-2 rounded-lg border px-3 py-2 text-[12px] ${storm ? 'border-orange-300/60 bg-orange-400/15 text-orange-100' : 'border-white/10 bg-white/5 text-white/70'}`}>{storm ? '☄ Geomagnetic storm in progress: a coronal mass ejection (CME) is hitting Earth at ~1,500 km/s. The magnetopause is pushed inward to ~7 Earth radii, the auroral ovals expand toward the equator, and satellites & power grids are at risk.' : 'Quiet conditions: a steady 400 km/s wind of protons and electrons flows past. The magnetopause sits ~10 Earth radii sunward.'}</div>
      <Section title="Follow the particles">
        <ul className="text-[12px] text-white/75 space-y-1.5">
          <li>• <b className="text-amber-200">Yellow</b> particles: solar wind streaming from the Sun (right).</li>
          <li>• <b className="text-orange-300">Orange</b>: slowed & heated behind the <b className="text-white">bow shock</b>, then deflected around the <b className="text-white">magnetopause</b>.</li>
          <li>• <b className="text-green-300">Green</b>: particles funnelled through the polar <b className="text-white">cusps</b> down field lines – they excite oxygen & nitrogen to create the <b className="text-white">aurora</b>.</li>
          <li>• The night-side field is stretched into a <b className="text-white">magnetotail</b> hundreds of Earth radii long.</li>
          <li>• Trapped particles bounce between poles inside the <b className="text-fuchsia-300">Van Allen belts</b>.</li>
        </ul>
      </Section>
      <Section title="Why it matters">
        <p className="text-[12px] text-white/75 leading-relaxed">Earth's dynamo – convection in the liquid-iron outer core – creates a field of about 25–65 µT at the surface. It deflects most of the wind that would otherwise strip our atmosphere, as happened to Mars after its field faded ~4 billion years ago. The 1859 Carrington event, the strongest storm on record, set telegraph wires sparking; a repeat today could damage satellites and transformers.</p>
      </Section>
      <Section title="Numbers">
        <div className="grid grid-cols-2 gap-1.5">
          <Stat k="Wind speed" v="300–800 km/s" />
          <Stat k="Density at Earth" v="≈ 5 protons / cm³" />
          <Stat k="Magnetopause" v="≈ 10 R⊕ (6–7 R⊕ in storms)" />
          <Stat k="Aurora altitude" v="100–300 km" />
          <Stat k="Field tilt" v="≈ 11° from spin axis" />
          <Stat k="Travel time Sun→Earth" v="2–4 days (CME: 15–18 h)" />
        </div>
      </Section>
    </div>
  );
}

function SeasonsPanel() {
  const day = useStore(s => s.dayOfYear); const lat = useStore(s => s.latitude);
  const dec = subsolarLat(day); const len = dayLength(lat, day);
  const north = dec > 1 ? 'Summer half' : dec < -1 ? 'Winter half' : 'Equinox';
  const season = (northHemi: boolean) => { const d = northHemi ? dec : -dec; if (Math.abs(dec) < 1) return 'Equinox – equal day & night'; if (d > 20) return 'Summer solstice time'; if (d > 0) return day > 172 && day < 265 && northHemi || !northHemi && (day > 355 || day < 79) ? 'Late summer' : 'Spring → summer'; if (d < -20) return 'Winter solstice time'; return 'Autumn → winter'; };
  return (
    <div>
      <div className="text-[18px] font-bold text-white">Why Earth has seasons</div>
      <div className="grid grid-cols-2 gap-1.5 mt-2">
        <Stat k="Sun overhead at latitude" v={`${Math.abs(dec).toFixed(1)}° ${dec >= 0 ? 'N' : 'S'}`} />
        <Stat k={`Day length at ${Math.abs(lat)}° ${lat >= 0 ? 'N' : 'S'}`} v={len === 24 ? '24 h – midnight Sun' : len === 0 ? '0 h – polar night' : `${Math.floor(len)} h ${Math.round((len % 1) * 60)} min`} />
        <Stat k="Northern hemisphere" v={season(true)} />
        <Stat k="Southern hemisphere" v={season(false)} />
        <Stat k="Noon Sun altitude" v={`${Math.max(0, 90 - Math.abs(lat - dec)).toFixed(0)}° above horizon`} />
        <Stat k="Hemisphere tilt" v={north} />
      </div>
      <Section title="The key idea">
        <p className="text-[12px] text-white/75 leading-relaxed">Earth's axis stays pointed at the same spot in space (near Polaris) all year. So as Earth travels around the Sun, first one hemisphere and then the other leans toward the Sun. The leaning hemisphere gets <b className="text-white">higher, more direct sunlight for more hours</b> – summer. The yellow latitude ring shows how much of a day that latitude spends in sunlight.</p>
      </Section>
      <Section title="Common misconception">
        <p className="text-[12px] text-white/75 leading-relaxed">Seasons are <b className="text-white">not</b> caused by distance: Earth is closest to the Sun (perihelion, 147.1 M km) around 3 January – in northern winter – and farthest (152.1 M km) in early July. The 3% difference is tiny compared with the effect of the tilt.</p>
      </Section>
      <Section title="Explore">
        <ul className="text-[12px] text-white/70 space-y-1">
          <li>• Set latitude to 70° N and the date to Jun 21 → the ring is fully lit: midnight Sun.</li>
          <li>• Set 23.4° N on Jun 21 → noon Sun exactly overhead (Tropic of Cancer).</li>
          <li>• Compare Sydney and London on Dec 21.</li>
        </ul>
      </Section>
    </div>
  );
}

export function RightPanel() {
  const mode = useStore(s => s.mode); const open = useStore(s => s.rightOpen); const setOpen = useStore(s => s.setRightOpen); const selectedId = useStore(s => s.selectedId);
  const [view, setView] = useState<'lab' | 'body'>('lab');
  useEffect(() => { setView(mode === 'system' || mode === 'lab' ? 'body' : 'lab'); }, [mode]);
  useEffect(() => { if (selectedId && (mode === 'system' || mode === 'lab')) setView('body'); }, [selectedId, mode]);
  if (mode === 'quiz') return null;
  const labMode = mode !== 'system' && mode !== 'lab';
  return (
    <aside className={`pointer-events-auto absolute z-20 right-3 top-[64px] bottom-14 lg:bottom-3 w-[360px] max-w-[calc(100vw-24px)] transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-[400px]'}`}>
      <div className="h-full flex flex-col rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="px-4 pt-3 pb-2 border-b border-white/10 flex items-center justify-between">
          <div className="flex gap-1">
            {labMode && <button onClick={() => setView('lab')} className={`px-2.5 py-1 rounded-md text-[11px] border ${view === 'lab' ? 'bg-cyan-400/20 border-cyan-300/60 text-white' : 'border-white/10 text-white/60'}`}>Lab readout</button>}
            <button onClick={() => setView('body')} className={`px-2.5 py-1 rounded-md text-[11px] border ${view === 'body' || !labMode ? 'bg-cyan-400/20 border-cyan-300/60 text-white' : 'border-white/10 text-white/60'}`}>Body dossier</button>
          </div>
          <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-sm px-1">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 custom-scroll">
          {labMode && view === 'lab' ? (
            <>
              {mode === 'phases' && <PhasePanel />}
              {mode === 'eclipse' && <EclipsePanel />}
              {mode === 'magnetosphere' && <MagnetoPanel />}
              {mode === 'seasons' && <SeasonsPanel />}
            </>
          ) : <BodyPanel />}
          <div className="my-4 border-t border-white/10" />
          <AskBox ctxId={selectedId} />
          <div className="mt-4 text-[10px] text-white/35 leading-relaxed">Textures: Solar System Scope (CC BY 4.0) · Orbital elements: NASA/JPL · Built with React Three Fiber for classrooms, colleges and curious minds.</div>
        </div>
      </div>
    </aside>
  );
}

export function RightOpenTab() {
  const open = useStore(s => s.rightOpen); const setOpen = useStore(s => s.setRightOpen); const mode = useStore(s => s.mode); const selectedId = useStore(s => s.selectedId);
  if (open || mode === 'quiz') return null;
  const b = selectedId ? getBody(selectedId) : null;
  return <button onClick={() => setOpen(true)} className="pointer-events-auto absolute z-20 right-3 top-[72px] rounded-xl border border-white/10 bg-black/60 backdrop-blur px-3 py-2 text-[12px] text-white/80 hover:bg-white/10">ⓘ {b ? b.name : 'Info'}</button>;
}
