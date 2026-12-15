import { create } from 'zustand';
import { sim } from './lib/sim';

export type Mode = 'system' | 'lab' | 'phases' | 'eclipse' | 'magnetosphere' | 'seasons' | 'quiz';

export const MODES: { id: Mode; label: string; icon: string; blurb: string }[] = [
  { id: 'system', label: 'Solar System', icon: '☀', blurb: 'Explore the whole system with real planetary positions.' },
  { id: 'lab', label: 'Planet Lab', icon: '🪐', blurb: 'A department for every planet – moons, interior, atmosphere.' },
  { id: 'phases', label: 'Moon Phases', icon: '🌙', blurb: 'Sun–Earth–Moon in 3D: how the phases and terminator work.' },
  { id: 'eclipse', label: 'Eclipses', icon: '🌑', blurb: 'Solar & lunar eclipses with umbra, penumbra and the Blood Moon.' },
  { id: 'magnetosphere', label: 'Solar Wind', icon: '🧲', blurb: 'Solar wind hitting Earth’s magnetic field; auroras & storms.' },
  { id: 'seasons', label: 'Seasons', icon: '🍂', blurb: 'Axial tilt, solstices, equinoxes and day length.' },
  { id: 'quiz', label: 'Quiz', icon: '🎓', blurb: 'Test what you learned.' },
];

interface State {
  mode: Mode; setMode: (m: Mode) => void;
  selectedId: string | null; select: (id: string | null) => void;
  focusId: string | null; focus: (id: string | null) => void;
  hoverId: string | null; setHover: (id: string | null) => void;
  labPlanet: string; setLabPlanet: (id: string) => void;
  labCutaway: boolean; setLabCutaway: (v: boolean) => void;
  labAlt: boolean; setLabAlt: (v: boolean) => void;
  showOrbits: boolean; showLabels: boolean; showMoons: boolean; showBelts: boolean; trueDistance: boolean; bloom: boolean; showMoonLabels: boolean;
  toggle: (k: 'showOrbits' | 'showLabels' | 'showMoons' | 'showBelts' | 'trueDistance' | 'bloom' | 'showMoonLabels' | 'labCutaway') => void;
  speed: number; setSpeed: (v: number) => void;
  paused: boolean; setPaused: (v: boolean) => void;
  // Moon phases lab
  phaseAge: number; setPhaseAge: (v: number) => void; phasePlaying: boolean; setPhasePlaying: (v: boolean) => void;
  phaseSpeed: number; setPhaseSpeed: (v: number) => void; nodeAngle: number; setNodeAngle: (v: number) => void;
  showInclination: boolean; setShowInclination: (v: boolean) => void; phaseTrueScale: boolean; setPhaseTrueScale: (v: boolean) => void;
  showShadowCones: boolean; setShowShadowCones: (v: boolean) => void;
  // Eclipse lab
  eclipseType: 'solar' | 'lunar'; setEclipseType: (v: 'solar' | 'lunar') => void;
  eclipseOffset: number; setEclipseOffset: (v: number) => void; eclipseLat: number; setEclipseLat: (v: number) => void;
  moonDistance: number; setMoonDistance: (v: number) => void; eclipseView: 'space' | 'earth' | 'top'; setEclipseView: (v: 'space' | 'earth' | 'top') => void;
  eclipsePlaying: boolean; setEclipsePlaying: (v: boolean) => void;
  // Magnetosphere
  storm: boolean; setStorm: (v: boolean) => void; showFieldLines: boolean; setShowFieldLines: (v: boolean) => void;
  showBelts2: boolean; setShowBelts2: (v: boolean) => void; showBoundaries: boolean; setShowBoundaries: (v: boolean) => void;
  // Seasons
  dayOfYear: number; setDayOfYear: (v: number) => void; latitude: number; setLatitude: (v: number) => void; seasonsPlaying: boolean; setSeasonsPlaying: (v: boolean) => void;
  // UI
  leftOpen: boolean; rightOpen: boolean; setLeftOpen: (v: boolean) => void; setRightOpen: (v: boolean) => void;
  tourStep: number; setTourStep: (v: number) => void;
}

export const useStore = create<State>((set, get) => ({
  mode: 'system', setMode: (mode) => set({ mode, hoverId: null }),
  selectedId: 'earth', select: (selectedId) => set({ selectedId, rightOpen: selectedId ? true : get().rightOpen }),
  focusId: null, focus: (focusId) => set({ focusId }),
  hoverId: null, setHover: (hoverId) => set({ hoverId }),
  labPlanet: 'mars', setLabPlanet: (labPlanet) => set({ labPlanet, selectedId: labPlanet }),
  labCutaway: false, setLabCutaway: (labCutaway) => set({ labCutaway }),
  labAlt: false, setLabAlt: (labAlt) => set({ labAlt }),
  showOrbits: true, showLabels: true, showMoons: true, showBelts: true, trueDistance: false, bloom: true, showMoonLabels: true,
  toggle: (k) => set({ [k]: !get()[k] } as Partial<State>),
  speed: sim.speed, setSpeed: (speed) => { sim.speed = speed; set({ speed }); },
  paused: false, setPaused: (paused) => { sim.paused = paused; set({ paused }); },
  phaseAge: 7.4, setPhaseAge: (phaseAge) => set({ phaseAge }), phasePlaying: true, setPhasePlaying: (phasePlaying) => set({ phasePlaying }),
  phaseSpeed: 1, setPhaseSpeed: (phaseSpeed) => set({ phaseSpeed }), nodeAngle: 35, setNodeAngle: (nodeAngle) => set({ nodeAngle }),
  showInclination: true, setShowInclination: (showInclination) => set({ showInclination }), phaseTrueScale: false, setPhaseTrueScale: (phaseTrueScale) => set({ phaseTrueScale }),
  showShadowCones: true, setShowShadowCones: (showShadowCones) => set({ showShadowCones }),
  eclipseType: 'solar', setEclipseType: (eclipseType) => set({ eclipseType, eclipseOffset: 0, eclipseView: 'space' }),
  eclipseOffset: 0, setEclipseOffset: (eclipseOffset) => set({ eclipseOffset }), eclipseLat: 0.25, setEclipseLat: (eclipseLat) => set({ eclipseLat }),
  moonDistance: 0.5, setMoonDistance: (moonDistance) => set({ moonDistance }), eclipseView: 'space', setEclipseView: (eclipseView) => set({ eclipseView }),
  eclipsePlaying: false, setEclipsePlaying: (eclipsePlaying) => set({ eclipsePlaying }),
  storm: false, setStorm: (storm) => set({ storm }), showFieldLines: true, setShowFieldLines: (showFieldLines) => set({ showFieldLines }),
  showBelts2: true, setShowBelts2: (showBelts2) => set({ showBelts2 }), showBoundaries: true, setShowBoundaries: (showBoundaries) => set({ showBoundaries }),
  dayOfYear: 172, setDayOfYear: (dayOfYear) => set({ dayOfYear }), latitude: 45, setLatitude: (latitude) => set({ latitude }), seasonsPlaying: false, setSeasonsPlaying: (seasonsPlaying) => set({ seasonsPlaying }),
  leftOpen: typeof window === 'undefined' || window.innerWidth >= 1024, rightOpen: typeof window === 'undefined' || window.innerWidth >= 1280, setLeftOpen: (leftOpen) => set({ leftOpen }), setRightOpen: (rightOpen) => set({ rightOpen }),
  tourStep: 0, setTourStep: (tourStep) => set({ tourStep }),
}));
