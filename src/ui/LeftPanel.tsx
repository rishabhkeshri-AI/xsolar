import { useStore, MODES } from '../store';
import { ALL_BODIES, PLANETS, getPlanet } from '../data/bodies';
import { SPEED_PRESETS, formatSpeed } from '../lib/sim';
import { Section, Toggle, Slider, Btn } from './common';
import { usePhaseSim } from './hooks';
import { SYNODIC, phaseSim } from '../scenes/MoonEarthScene';
import { KEY_DAYS } from '../scenes/SeasonsScene';

function SystemControls() {
  const s = useStore();
  const sel = s.selectedId ? getPlanet(s.selectedId) ?? PLANETS.find(p => p.moons.some(m => m.id === s.selectedId)) : null;
  const idx = SPEED_PRESETS.findIndex(p => Math.abs(p.value - s.speed) < 1e-9);
  return (
    <>
      <Section title="Navigate">
        <div className="grid grid-cols-5 gap-1">
          {ALL_BODIES.map(b => (
            <button key={b.id} onClick={() => { s.select(b.id); s.focus(b.id); }} title={b.name}
              className={`flex flex-col items-center gap-1 rounded-lg py-1.5 border transition ${s.selectedId === b.id ? 'border-cyan-300/70 bg-cyan-400/15' : 'border-white/5 bg-white/[0.03] hover:bg-white/10'}`}>
              <span className="w-4 h-4 rounded-full shadow-inner" style={{ background: `radial-gradient(circle at 35% 35%, #fff8 0%, ${b.color} 45%, #0006 100%)` }} />
              <span className="text-[9px] text-white/75 truncate w-full text-center px-0.5">{b.id === 'sun' ? 'Sun' : b.name}</span>
            </button>
          ))}
        </div>
        {sel && sel.moons.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {sel.moons.map(m => <Btn key={m.id} small active={s.selectedId === m.id} onClick={() => { s.select(m.id); s.focus(m.id); }}>{m.name}</Btn>)}
          </div>
        )}
        <div className="mt-2 flex gap-1">
          <Btn small onClick={() => { s.focus(null); }}>⟲ Overview</Btn>
          <Btn small onClick={() => { s.setMode('lab'); if (sel) s.setLabPlanet(sel.id); }}>Open Planet Lab →</Btn>
        </div>
      </Section>
      <Section title="Time control">
        <Slider label="Speed" value={idx < 0 ? 3 : idx} min={0} max={SPEED_PRESETS.length - 1} step={1} onChange={v => s.setSpeed(SPEED_PRESETS[Math.round(v)].value)} format={() => formatSpeed(s.speed)} />
        <div className="flex gap-1 px-2"><Btn small active={!s.paused} onClick={() => s.setPaused(false)}>▶ Run</Btn><Btn small active={s.paused} onClick={() => s.setPaused(true)}>❚❚ Pause</Btn></div>
      </Section>
      <Section title="Display">
        <Toggle label="Orbit paths" value={s.showOrbits} onChange={() => s.toggle('showOrbits')} />
        <Toggle label="Labels" value={s.showLabels} onChange={() => s.toggle('showLabels')} />
        <Toggle label="Moon labels" value={s.showMoonLabels} onChange={() => s.toggle('showMoonLabels')} hint="Shown for the planet you are focused on" />
        <Toggle label="Moons" value={s.showMoons} onChange={() => s.toggle('showMoons')} />
        <Toggle label="Asteroid & Kuiper belts" value={s.showBelts} onChange={() => s.toggle('showBelts')} />
        <Toggle label="True distances" value={s.trueDistance} onChange={() => { s.toggle('trueDistance'); s.focus(null); }} hint="1 AU = 100 units. Space is mostly empty! Planet sizes stay enlarged." />
        <Toggle label="Bloom / glow" value={s.bloom} onChange={() => s.toggle('bloom')} hint="Turn off on slow computers" />
      </Section>
    </>
  );
}

function LabControls() {
  const s = useStore(); const p = getPlanet(s.labPlanet);
  return (
    <>
      <Section title="Choose a department">
        <div className="grid grid-cols-5 gap-1">
          {ALL_BODIES.map(b => (
            <button key={b.id} onClick={() => { s.setLabPlanet(b.id); s.setLabCutaway(false); }} className={`flex flex-col items-center gap-1 rounded-lg py-1.5 border transition ${s.labPlanet === b.id ? 'border-cyan-300/70 bg-cyan-400/15' : 'border-white/5 bg-white/[0.03] hover:bg-white/10'}`}>
              <span className="w-4 h-4 rounded-full" style={{ background: `radial-gradient(circle at 35% 35%, #fff8 0%, ${b.color} 45%, #0006 100%)` }} />
              <span className="text-[9px] text-white/75 truncate w-full text-center">{b.id === 'sun' ? 'Sun' : b.name}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title={`${p?.name ?? ''} lab tools`}>
        {p?.id !== 'sun' && <Toggle label="Interior cutaway" value={s.labCutaway} onChange={v => s.setLabCutaway(v)} hint="Slice the planet open to see its layers" />}
        {p?.id === 'venus' && <Toggle label="Radar view beneath the clouds" value={s.labAlt} onChange={v => s.setLabAlt(v)} hint="Magellan radar map of the surface" />}
        {p?.id !== 'venus' && p?.id !== 'sun' && <Toggle label="Latitude grid" value={s.labAlt} onChange={v => s.setLabAlt(v)} />}
        <Toggle label="Show moons & orbits" value={s.showOrbits} onChange={() => s.toggle('showOrbits')} />
        <Toggle label="Bloom / glow" value={s.bloom} onChange={() => s.toggle('bloom')} />
        <div className="flex gap-1 px-2 mt-1"><Btn small onClick={() => s.focus(null)}>⟲ Reset camera</Btn><Btn small onClick={() => { s.focus(p?.id ?? null); s.select(p?.id ?? null); }}>Focus planet</Btn></div>
      </Section>
      <Section title="Time">
        <Slider label="Speed" value={Math.max(0, SPEED_PRESETS.findIndex(x => Math.abs(x.value - s.speed) < 1e-9))} min={0} max={SPEED_PRESETS.length - 1} step={1} onChange={v => s.setSpeed(SPEED_PRESETS[Math.round(v)].value)} format={() => formatSpeed(s.speed)} />
      </Section>
    </>
  );
}

function PhaseControls() {
  const s = useStore(); const live = usePhaseSim();
  return (
    <>
      <Section title="Lunar month" right={<span className="font-mono text-[10px] text-white/50">{live.age.toFixed(1)} / 29.5 d</span>}>
        <Slider label="Age of the Moon (days since New Moon)" value={live.age} min={0} max={SYNODIC - 0.001} step={0.01} onChange={v => { phaseSim.age = v; s.setPhaseAge(v); }} onPointerDown={() => s.setPhasePlaying(false)} format={v => `${v.toFixed(1)} d`} />
        <div className="flex gap-1 px-2 flex-wrap">
          <Btn small active={s.phasePlaying} onClick={() => s.setPhasePlaying(!s.phasePlaying)}>{s.phasePlaying ? '❚❚ Pause' : '▶ Play'}</Btn>
          {[0.25, 1, 3].map(v => <Btn key={v} small active={s.phaseSpeed === v} onClick={() => s.setPhaseSpeed(v)}>{v}×</Btn>)}
        </div>
        <div className="grid grid-cols-4 gap-1 px-2 mt-2">
          {[['New', 0], ['1st Qtr', SYNODIC / 4], ['Full', SYNODIC / 2], ['3rd Qtr', (3 * SYNODIC) / 4]].map(([l, v]) => <Btn key={l as string} small onClick={() => { s.setPhasePlaying(false); phaseSim.age = v as number; s.setPhaseAge(v as number); }}>{l as string}</Btn>)}
        </div>
      </Section>
      <Section title="Orbit geometry">
        <Toggle label="5.1° orbital inclination" value={s.showInclination} onChange={v => s.setShowInclination(v)} hint="Why there is not an eclipse every month" />
        <Slider label="Rotate the line of nodes" value={s.nodeAngle} min={-90} max={90} step={1} onChange={v => s.setNodeAngle(v)} format={v => `${v.toFixed(0)}°`} />
        <Toggle label="True Earth–Moon distance" value={s.phaseTrueScale} onChange={v => s.setPhaseTrueScale(v)} hint="30 Earths fit between Earth and the Moon" />
        <Toggle label="Shadow cones (umbra / penumbra)" value={s.showShadowCones} onChange={v => s.setShowShadowCones(v)} />
      </Section>
      <Section title="Set up an eclipse">
        <div className="flex gap-1 px-2 flex-wrap">
          <Btn small onClick={() => { s.setPhasePlaying(false); s.setNodeAngle(0); s.setShowInclination(true); phaseSim.age = 0; s.setPhaseAge(0); }}>☀ Solar eclipse (New Moon on node)</Btn>
          <Btn small onClick={() => { s.setPhasePlaying(false); s.setNodeAngle(0); s.setShowInclination(true); phaseSim.age = SYNODIC / 2; s.setPhaseAge(SYNODIC / 2); }}>🌕 Lunar eclipse (Full Moon on node)</Btn>
          <Btn small onClick={() => { s.setMode('eclipse'); s.setPhaseTrueScale(true); }}>Open Eclipse lab →</Btn>
        </div>
      </Section>
    </>
  );
}

function EclipseControls() {
  const s = useStore(); const live = usePhaseSim();
  return (
    <>
      <Section title="Eclipse type">
        <div className="flex gap-1 px-2"><Btn active={s.eclipseType === 'solar'} onClick={() => s.setEclipseType('solar')}>☀ Solar eclipse</Btn><Btn active={s.eclipseType === 'lunar'} onClick={() => s.setEclipseType('lunar')}>🌕 Lunar eclipse</Btn></div>
      </Section>
      <Section title="Camera">
        <div className="flex gap-1 px-2 flex-wrap">
          <Btn small active={s.eclipseView === 'space'} onClick={() => s.setEclipseView('space')}>Space view</Btn>
          <Btn small active={s.eclipseView === 'top'} onClick={() => s.setEclipseView('top')}>Top-down</Btn>
          <Btn small active={s.eclipseView === 'earth'} onClick={() => s.setEclipseView('earth')}>{s.eclipseType === 'solar' ? 'From the ground (totality path)' : 'From Earth'}</Btn>
        </div>
      </Section>
      <Section title="Alignment">
        <Slider label="Moon along its orbit (days from exact syzygy)" value={live.offset} min={-1} max={1} step={0.002} onChange={v => { phaseSim.offset = v; s.setEclipseOffset(v); }} onPointerDown={() => s.setEclipsePlaying(false)} format={v => `${v >= 0 ? '+' : ''}${(v * 24).toFixed(1)} h`} />
        <div className="flex gap-1 px-2"><Btn small active={s.eclipsePlaying} onClick={() => s.setEclipsePlaying(!s.eclipsePlaying)}>{s.eclipsePlaying ? '❚❚ Pause' : '▶ Animate passage'}</Btn><Btn small onClick={() => { s.setEclipsePlaying(false); phaseSim.offset = 0; s.setEclipseOffset(0); }}>Center</Btn></div>
        <Slider label="Moon above/below the ecliptic (node offset)" value={s.eclipseLat} min={-1} max={1} step={0.01} onChange={v => s.setEclipseLat(v)} format={v => `${(5.145 * Math.sin(v * 20 * Math.PI / 180)).toFixed(2)}° lat`} />
        <Slider label="Moon distance (perigee → apogee)" value={s.moonDistance} min={0} max={1} step={0.01} onChange={v => s.setMoonDistance(v)} format={v => `${Math.round(363300 + v * 42200).toLocaleString()} km`} />
      </Section>
      <Section title="Display">
        <Toggle label="True Earth–Moon distance" value={s.phaseTrueScale} onChange={v => s.setPhaseTrueScale(v)} hint="Keep ON for correct total vs annular geometry" />
        <Toggle label="Shadow cones" value={s.showShadowCones} onChange={v => s.setShowShadowCones(v)} />
        <Toggle label="Bloom / glow" value={s.bloom} onChange={() => s.toggle('bloom')} />
      </Section>
    </>
  );
}

function MagnetoControls() {
  const s = useStore();
  return (
    <>
      <Section title="Space weather">
        <Toggle label="☄ Coronal mass ejection (storm)" value={s.storm} onChange={v => s.setStorm(v)} hint="Faster, denser wind compresses the magnetosphere; auroras expand" />
      </Section>
      <Section title="Layers">
        <Toggle label="Magnetic field lines" value={s.showFieldLines} onChange={v => s.setShowFieldLines(v)} />
        <Toggle label="Bow shock & magnetopause" value={s.showBoundaries} onChange={v => s.setShowBoundaries(v)} />
        <Toggle label="Van Allen radiation belts" value={s.showBelts2} onChange={v => s.setShowBelts2(v)} />
        <Toggle label="Bloom / glow" value={s.bloom} onChange={() => s.toggle('bloom')} />
      </Section>
    </>
  );
}

function SeasonControls() {
  const s = useStore();
  const d = new Date(Date.UTC(2025, 0, 1) + s.dayOfYear * 86400000);
  return (
    <>
      <Section title="Day of year" right={<span className="font-mono text-[10px] text-white/50">{d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })}</span>}>
        <Slider label="Earth's position in its orbit" value={s.dayOfYear} min={0} max={365} step={1} onChange={v => s.setDayOfYear(v)} onPointerDown={() => s.setSeasonsPlaying(false)} format={v => `day ${v.toFixed(0)}`} />
        <div className="flex gap-1 px-2 flex-wrap">
          <Btn small active={s.seasonsPlaying} onClick={() => s.setSeasonsPlaying(!s.seasonsPlaying)}>{s.seasonsPlaying ? '❚❚ Pause' : '▶ Play year'}</Btn>
          {KEY_DAYS.map(k => <Btn key={k.name} small onClick={() => { s.setSeasonsPlaying(false); s.setDayOfYear(k.day); }}>{k.date}</Btn>)}
        </div>
      </Section>
      <Section title="Observer">
        <Slider label="Latitude" value={s.latitude} min={-90} max={90} step={1} onChange={v => s.setLatitude(v)} format={v => `${Math.abs(v).toFixed(0)}° ${v >= 0 ? 'N' : 'S'}`} />
        <div className="flex gap-1 px-2 flex-wrap">{[['Equator', 0], ['Delhi 28°N', 28], ['London 51°N', 51], ['Arctic 70°N', 70], ['Sydney 34°S', -34]].map(([l, v]) => <Btn key={l as string} small onClick={() => s.setLatitude(v as number)}>{l as string}</Btn>)}</div>
      </Section>
      <Section title="Camera">
        <div className="flex gap-1 px-2"><Btn small onClick={() => s.focus(null)}>Overview</Btn><Btn small onClick={() => s.focus('earth')}>Follow Earth</Btn></div>
      </Section>
    </>
  );
}

export function LeftPanel() {
  const mode = useStore(s => s.mode); const open = useStore(s => s.leftOpen); const setOpen = useStore(s => s.setLeftOpen);
  const m = MODES.find(x => x.id === mode)!;
  if (mode === 'quiz') return null;
  return (
    <aside className={`pointer-events-auto absolute z-20 left-3 top-[64px] bottom-14 lg:bottom-3 w-[290px] max-w-[calc(100vw-24px)] transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-[320px]'}`}>
      <div className="h-full flex flex-col rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="px-4 pt-3 pb-2 border-b border-white/10 flex items-start justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-300/70">Command center</div>
            <div className="text-[15px] font-semibold text-white">{m.icon} {m.label}</div>
            <div className="text-[11px] text-white/50 leading-snug mt-0.5">{m.blurb}</div>
          </div>
          <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-sm px-1">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-3 custom-scroll">
          {mode === 'system' && <SystemControls />}
          {mode === 'lab' && <LabControls />}
          {mode === 'phases' && <PhaseControls />}
          {mode === 'eclipse' && <EclipseControls />}
          {mode === 'magnetosphere' && <MagnetoControls />}
          {mode === 'seasons' && <SeasonControls />}
        </div>
        <div className="px-4 py-2 border-t border-white/10 text-[10px] text-white/40 leading-snug">Drag to orbit · Scroll to zoom · Click any body to inspect it</div>
      </div>
      {!open && null}
    </aside>
  );
}

export function LeftOpenTab() {
  const open = useStore(s => s.leftOpen); const setOpen = useStore(s => s.setLeftOpen); const mode = useStore(s => s.mode);
  if (open || mode === 'quiz') return null;
  return <button onClick={() => setOpen(true)} className="pointer-events-auto absolute z-20 left-3 top-[72px] rounded-xl border border-white/10 bg-black/60 backdrop-blur px-3 py-2 text-[12px] text-white/80 hover:bg-white/10">☰ Command center</button>;
}
