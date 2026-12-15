// Mutable simulation clock shared by the 3D scenes (kept outside React state for performance).
export const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

export const sim = {
  /** Days since J2000.0 epoch */
  days: (Date.now() - J2000_MS) / 86400000,
  /** Simulated days per real second */
  speed: 0.1,
  paused: false,
  /** Real elapsed seconds (for shader animation) */
  elapsed: 0,
};

export function simDate(): Date { return new Date(J2000_MS + sim.days * 86400000); }
export function setSimNow() { sim.days = (Date.now() - J2000_MS) / 86400000; }
export function setSimDate(d: Date) { sim.days = (d.getTime() - J2000_MS) / 86400000; }

export const SPEED_PRESETS: { label: string; value: number }[] = [
  { label: 'Real time', value: 1 / 86400 },
  { label: '1 min/s', value: 1 / 1440 },
  { label: '1 hour/s', value: 1 / 24 },
  { label: '2.4 h/s', value: 0.1 },
  { label: '1 day/s', value: 1 },
  { label: '1 week/s', value: 7 },
  { label: '1 month/s', value: 30 },
  { label: '1 year/s', value: 365.25 },
];

export function formatSpeed(v: number) {
  if (v < 1 / 1000) return 'Real time';
  if (v < 1 / 24) return `${(v * 1440).toFixed(0)} min/s`;
  if (v < 1) return `${(v * 24).toFixed(1)} h/s`;
  if (v < 30) return `${v.toFixed(1)} days/s`;
  if (v < 365) return `${(v / 30.44).toFixed(1)} months/s`;
  return `${(v / 365.25).toFixed(1)} years/s`;
}
