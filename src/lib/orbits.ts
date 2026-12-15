import * as THREE from 'three';
import type { OrbitalElements, PlanetData, MoonData } from '../data/bodies';

const DEG = Math.PI / 180;
export const AU_UNITS = 100; // true-distance mode: 1 AU = 100 scene units
export const SUN_VISUAL_RADIUS = 5;

/** Heliocentric position (scene coordinates, AU) from JPL Keplerian elements. days = days since J2000. */
export function keplerPosition(el: OrbitalElements, days: number, out: THREE.Vector3): THREE.Vector3 {
  const T = days / 36525;
  const a = el.a[0] + el.a[1] * T;
  const e = el.e[0] + el.e[1] * T;
  const I = (el.I[0] + el.I[1] * T) * DEG;
  const L = el.L[0] + el.L[1] * T;
  const wbar = el.wbar[0] + el.wbar[1] * T;
  const node = (el.node[0] + el.node[1] * T) * DEG;
  const w = (wbar) * DEG - node;
  let M = ((L - wbar) % 360) * DEG;
  if (M > Math.PI) M -= 2 * Math.PI; else if (M < -Math.PI) M += 2 * Math.PI;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 10; i++) {
    const dE = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E));
    E += dE;
    if (Math.abs(dE) < 1e-8) break;
  }
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(node), sO = Math.sin(node), cI = Math.cos(I), sI = Math.sin(I);
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp;
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp;
  const z = (sw * sI) * xp + (cw * sI) * yp;
  // ecliptic (x,y,z) -> scene (x, z, -y): ecliptic plane = XZ, north = +Y
  return out.set(x, z, -y);
}

/** Map a heliocentric vector in AU to scene units (compressed or true distances). */
export function scaleHelio(v: THREE.Vector3, trueDistance: boolean): THREE.Vector3 {
  if (trueDistance) return v.multiplyScalar(AU_UNITS);
  const r = v.length();
  if (r < 1e-9) return v;
  return v.multiplyScalar((27 * Math.sqrt(r)) / r);
}

export function planetVisualRadius(p: PlanetData): number {
  if (p.id === 'sun') return SUN_VISUAL_RADIUS;
  return Math.pow(p.radiusKm / 6371, 0.6);
}

export function moonVisualRadius(mo: MoonData): number {
  return Math.max(0.13, Math.pow(mo.radiusKm / 6371, 0.6) * 0.9);
}

export function moonVisualDistance(p: PlanetData, idx: number): number {
  const pr = planetVisualRadius(p);
  const start = p.rings && p.rings.opacity > 0.5 ? 2.6 : 1.9;
  return pr * (start + 0.75 * idx);
}

export function moonAngle(mo: MoonData, days: number): number {
  const phase0 = (mo.id.charCodeAt(0) * 0.7 + mo.id.length * 1.3) % (Math.PI * 2);
  const dir = mo.retrograde ? -1 : 1;
  return phase0 + dir * (days / mo.periodDays) * Math.PI * 2;
}

export function moonLocalPosition(mo: MoonData, dist: number, days: number, out: THREE.Vector3): THREE.Vector3 {
  const a = moonAngle(mo, days);
  return out.set(Math.cos(a) * dist, 0, -Math.sin(a) * dist);
}

export function spinAngle(dayHours: number, days: number): number {
  if (!dayHours) return 0;
  return ((days * 24) / dayHours) * Math.PI * 2;
}

/** Sample a full orbit path (scene units). */
export function orbitPath(p: PlanetData, days: number, trueDistance: boolean, segments = 256): THREE.Vector3[] {
  if (!p.elements) return [];
  const pts: THREE.Vector3[] = [];
  const period = p.yearDays;
  for (let i = 0; i <= segments; i++) {
    const v = keplerPosition(p.elements, days + (i / segments) * period, new THREE.Vector3());
    pts.push(scaleHelio(v, trueDistance));
  }
  return pts;
}

export function formatDate(d: Date) {
  return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
}
