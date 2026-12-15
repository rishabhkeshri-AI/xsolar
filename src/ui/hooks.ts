import { useEffect, useState } from 'react';
import { phaseSim, phaseName, type EclipseKind } from '../scenes/MoonEarthScene';

export interface PhaseSnapshot { age: number; offset: number; name: string; illum: number; solar: EclipseKind; lunar: EclipseKind; moonDistKm: number }

/** Polls the mutable Moon/Earth simulation state at 10 Hz for UI display. */
export function usePhaseSim(): PhaseSnapshot {
  const [s, setS] = useState<PhaseSnapshot>(() => snap());
  useEffect(() => { const t = setInterval(() => setS(snap()), 100); return () => clearInterval(t); }, []);
  return s;
}
function snap(): PhaseSnapshot {
  return { age: phaseSim.age, offset: phaseSim.offset, name: phaseName(phaseSim.age), illum: phaseSim.illum, solar: phaseSim.solar, lunar: phaseSim.lunar, moonDistKm: phaseSim.moonDistKm };
}
