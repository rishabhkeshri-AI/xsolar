// X SOLAR – scientific data for the Sun, planets, dwarf planets and major moons.
// Orbital elements: JPL/Standish "Keplerian Elements for Approximate Positions of the Major Planets" (J2000, rates per century).

export type TexKey =
  | 'sun' | 'mercury' | 'venus' | 'venusSurface' | 'earthDay' | 'earthNight' | 'earthClouds'
  | 'moon' | 'mars' | 'jupiter' | 'saturn' | 'saturnRing' | 'uranus' | 'neptune' | 'pluto'
  | 'io' | 'europa' | 'titan' | 'rockGrey' | 'ice' | 'rockBrown' | 'pale' | 'stars';

export interface OrbitalElements {
  a: [number, number]; e: [number, number]; I: [number, number];
  L: [number, number]; wbar: [number, number]; node: [number, number];
}

export interface Layer { name: string; fraction: number; color: string; desc: string }

export interface MoonData {
  id: string; name: string; parent: string; radiusKm: number; distanceKm: number; periodDays: number;
  retrograde?: boolean; texture: TexKey; color: string; discovered: string; description: string; facts: string[];
}

export interface PlanetData {
  id: string; name: string; kind: 'star' | 'planet' | 'dwarf'; texture: TexKey; color: string;
  radiusKm: number; mass: string; gravity: number; dayHours: number; yearDays: number; distanceAU: number;
  eccentricity: number; tilt: number; tempC: number; tempNote: string; atmosphere: string; moonCount: number;
  rings?: { inner: number; outer: number; opacity: number; color: string };
  atmo: { color: string; intensity: number; scale: number };
  description: string; facts: string[]; missions: string[]; interior: Layer[]; moons: MoonData[];
  elements?: OrbitalElements; namedMoons?: string; tagline: string;
}

const m = (
  id: string, name: string, parent: string, radiusKm: number, distanceKm: number, periodDays: number,
  texture: TexKey, color: string, discovered: string, description: string, facts: string[], retrograde = false,
): MoonData => ({ id, name, parent, radiusKm, distanceKm, periodDays, texture, color, discovered, description, facts, retrograde });

export const SUN: PlanetData = {
  id: 'sun', name: 'The Sun', kind: 'star', texture: 'sun', color: '#ffb347', tagline: 'G2V yellow dwarf star · 99.86% of the Solar System’s mass',
  radiusKm: 695700, mass: '1.989 × 10³⁰ kg (333,000 Earths)', gravity: 274, dayHours: 609.1, yearDays: 0, distanceAU: 0, eccentricity: 0, tilt: 7.25,
  tempC: 5505, tempNote: 'Photosphere ≈ 5,500 °C · Corona > 1,000,000 °C · Core ≈ 15,000,000 °C',
  atmosphere: '73% hydrogen, 25% helium, 2% heavier elements (plasma). Layers: photosphere → chromosphere → corona.',
  moonCount: 0, atmo: { color: '#ff9a2a', intensity: 1.2, scale: 1.3 },
  description: 'The Sun is a 4.6-billion-year-old main-sequence star at the heart of our Solar System. In its core, 600 million tonnes of hydrogen fuse into helium every second, releasing the energy that lights and warms every planet. Its visible "surface", the photosphere, bubbles with convection granules, while sunspots mark regions of intense magnetic activity. The Sun’s outer atmosphere, the corona, streams outward as the solar wind that shapes magnetospheres and auroras across the system.',
  facts: ['Light from the Sun takes 8 minutes 20 seconds to reach Earth.', 'About 1.3 million Earths could fit inside the Sun.', 'The Sun rotates faster at its equator (≈25 days) than at its poles (≈35 days) – differential rotation.', 'Solar activity follows an ~11-year sunspot cycle; the magnetic poles flip every cycle.', 'In ~5 billion years the Sun will swell into a red giant and later become a white dwarf.'],
  missions: ['Parker Solar Probe (2018– ) – first spacecraft to "touch" the corona', 'Solar Orbiter (ESA/NASA, 2020– )', 'SOHO (1995– )', 'SDO – Solar Dynamics Observatory (2010– )', 'Aditya-L1 (ISRO, 2023– )'],
  interior: [
    { name: 'Core', fraction: 0.25, color: '#ffffff', desc: 'Nuclear fusion zone, 15 million °C, 150 g/cm³.' },
    { name: 'Radiative zone', fraction: 0.7, color: '#ffd36b', desc: 'Energy slowly diffuses outward as photons over ~170,000 years.' },
    { name: 'Convective zone', fraction: 0.98, color: '#ff9a3c', desc: 'Hot plasma rises, cools and sinks, forming granules.' },
    { name: 'Photosphere', fraction: 1, color: '#ff6a1a', desc: 'The visible surface, ~5,500 °C, 400 km thick.' },
  ],
  moons: [],
};

export const PLANETS: PlanetData[] = [
  {
    id: 'mercury', name: 'Mercury', kind: 'planet', texture: 'mercury', color: '#b5aea5', tagline: 'Smallest planet · Fastest orbit · Extreme temperature swings',
    radiusKm: 2439.7, mass: '3.30 × 10²³ kg (0.055 Earths)', gravity: 3.7, dayHours: 1407.6, yearDays: 87.97, distanceAU: 0.387, eccentricity: 0.2056, tilt: 0.034,
    tempC: 167, tempNote: '−173 °C at night to +427 °C in daylight', atmosphere: 'Practically none – a thin exosphere of oxygen, sodium, hydrogen, helium and potassium blasted off the surface by the solar wind.',
    moonCount: 0, atmo: { color: '#c8bfae', intensity: 0.25, scale: 1.03 },
    description: 'Mercury is the innermost and smallest planet, a cratered, airless world that resembles our Moon. With no atmosphere to hold heat, it endures the most extreme temperature range in the Solar System. Its huge iron core makes up about 85% of its radius, and it has a surprisingly active magnetic field. Mercury’s 3:2 spin–orbit resonance means it rotates three times for every two orbits, so one solar day lasts 176 Earth days.',
    facts: ['One Mercury year (88 days) is shorter than its solar day (176 days).', 'Water ice hides in permanently shadowed craters at its poles.', 'Mercury’s orbit is the most eccentric of the eight planets (e = 0.206).', 'The Caloris Basin is a 1,550 km impact crater – one of the largest in the Solar System.', 'Mercury’s precessing orbit was an early confirmation of Einstein’s general relativity.'],
    missions: ['Mariner 10 (1974–75)', 'MESSENGER (orbited 2011–2015)', 'BepiColombo (ESA/JAXA, arriving 2026)'],
    interior: [
      { name: 'Iron core', fraction: 0.83, color: '#d8d8e0', desc: 'A partly molten iron core ~2,000 km in radius – 85% of the planet.' },
      { name: 'Silicate mantle', fraction: 0.97, color: '#8d6a4f', desc: 'A thin rocky mantle only ~400 km thick.' },
      { name: 'Crust', fraction: 1, color: '#a39a90', desc: 'Heavily cratered crust with lobate scarps from global shrinking.' },
    ],
    moons: [],
    elements: { a: [0.38709927, 0.00000037], e: [0.20563593, 0.00001906], I: [7.00497902, -0.00594749], L: [252.2503235, 149472.67411175], wbar: [77.45779628, 0.16047689], node: [48.33076593, -0.12534081] },
  },
  {
    id: 'venus', name: 'Venus', kind: 'planet', texture: 'venus', color: '#e6c48a', tagline: 'Hottest planet · Runaway greenhouse · Spins backwards',
    radiusKm: 6051.8, mass: '4.87 × 10²⁴ kg (0.815 Earths)', gravity: 8.87, dayHours: -5832.5, yearDays: 224.7, distanceAU: 0.723, eccentricity: 0.0068, tilt: 177.4,
    tempC: 464, tempNote: '≈ 464 °C everywhere – hot enough to melt lead', atmosphere: '96.5% carbon dioxide, 3.5% nitrogen, clouds of sulfuric acid. Surface pressure 92 bar – like 900 m under the ocean.',
    moonCount: 0, atmo: { color: '#f3d9a4', intensity: 0.9, scale: 1.06 },
    description: 'Venus is Earth’s "twin" in size and mass, yet its runaway greenhouse effect makes it the hottest planet. A crushing CO₂ atmosphere traps heat beneath reflective sulfuric-acid clouds that hide a volcanic landscape of vast lava plains, shield volcanoes and tesserae. Venus rotates retrograde – backwards – so slowly that a Venusian day is longer than its year, and the Sun rises in the west.',
    facts: ['Venus is the brightest natural object in the night sky after the Moon.', 'Its clouds whip around the planet every 4 days (super-rotation) while the surface rotates once in 243 days.', 'Over 1,600 major volcanoes dot the surface; some may still be active.', 'Phosphine detection claims (2020) sparked debate about possible cloud-level microbial life.', 'The Soviet Venera landers survived only ~2 hours on the surface.'],
    missions: ['Venera 7 – first landing on another planet (1970)', 'Magellan radar mapper (1990–94)', 'Venus Express (ESA, 2006–14)', 'Akatsuki (JAXA, 2015– )', 'VERITAS & DAVINCI (NASA, planned)', 'EnVision (ESA, planned)'],
    interior: [
      { name: 'Iron–nickel core', fraction: 0.5, color: '#e2d2b0', desc: '~3,000 km radius core; likely no solid inner core, no dynamo.' },
      { name: 'Rocky mantle', fraction: 0.97, color: '#b5683a', desc: 'Silicate mantle, hotter than Earth’s; global resurfacing ~500 Myr ago.' },
      { name: 'Basaltic crust', fraction: 1, color: '#c9a26b', desc: 'Volcanic plains and highland "continents" Ishtar and Aphrodite Terra.' },
    ],
    moons: [],
    elements: { a: [0.72333566, 0.0000039], e: [0.00677672, -0.00004107], I: [3.39467605, -0.0007889], L: [181.9790995, 58517.81538729], wbar: [131.60246718, 0.00268329], node: [76.67984255, -0.27769418] },
  },
  {
    id: 'earth', name: 'Earth', kind: 'planet', texture: 'earthDay', color: '#6ea8ff', tagline: 'Our home · The only known world with life · 71% ocean',
    radiusKm: 6371, mass: '5.97 × 10²⁴ kg', gravity: 9.81, dayHours: 23.934, yearDays: 365.256, distanceAU: 1, eccentricity: 0.0167, tilt: 23.44,
    tempC: 15, tempNote: '−89 °C (Antarctica) to +57 °C (Death Valley)', atmosphere: '78% nitrogen, 21% oxygen, 0.9% argon, 0.04% CO₂, variable water vapour. Surface pressure 1 bar. Ozone layer blocks UV.',
    moonCount: 1, atmo: { color: '#5ab0ff', intensity: 1.1, scale: 1.08 },
    description: 'Earth is the largest rocky planet and the only place known to harbour life. Liquid water covers 71% of its surface, plate tectonics recycle its crust, and a nitrogen–oxygen atmosphere shields the biosphere. A strong magnetic field generated in the liquid-iron outer core deflects the solar wind, producing auroras. Earth’s 23.4° axial tilt causes the seasons, and its large Moon stabilises that tilt over millions of years.',
    facts: ['Earth is not a perfect sphere – it bulges 43 km wider at the equator than pole-to-pole.', 'The Moon is slowly drifting away at 3.8 cm per year.', 'Earth’s magnetic poles wander and have flipped hundreds of times in geological history.', 'Day length grows by ~1.7 ms per century due to tidal friction.', 'Earth orbits the Sun at 29.8 km/s – 107,000 km/h.'],
    missions: ['International Space Station (2000– )', 'Landsat series (1972– )', 'GOES & Meteosat weather satellites', 'Terra, Aqua & Sentinel Earth observers', 'GPS / Galileo navigation constellations'],
    interior: [
      { name: 'Inner core', fraction: 0.19, color: '#fff2c4', desc: 'Solid iron–nickel ball, 1,220 km radius, ~5,400 °C – as hot as the Sun’s surface.' },
      { name: 'Outer core', fraction: 0.55, color: '#ffb35c', desc: 'Liquid iron & nickel; its convection generates the geomagnetic field.' },
      { name: 'Mantle', fraction: 0.99, color: '#d96b3a', desc: '2,900 km of hot, slowly flowing silicate rock driving plate tectonics.' },
      { name: 'Crust', fraction: 1, color: '#6b8f5c', desc: 'Thin oceanic (5–10 km) and continental (30–70 km) crust.' },
    ],
    moons: [
      m('moon', 'The Moon', 'earth', 1737.4, 384400, 27.3217, 'moon', '#c9c9c9', 'Prehistoric', 'Earth’s only natural satellite and the fifth-largest moon in the Solar System. Formed ~4.5 billion years ago when a Mars-sized body (Theia) collided with the young Earth. Tidally locked, it always shows the same face to Earth. Its phases, eclipses and tides have shaped calendars and cultures for millennia.', ['Only 12 people have walked on the Moon (Apollo 11–17, 1969–72).', 'Surface gravity is 1/6 of Earth’s.', 'Temperatures range from −173 °C to +127 °C.', 'The far side has far fewer dark maria than the near side.', 'Artemis missions aim to return humans to the lunar south pole.']),
    ],
    elements: { a: [1.00000261, 0.00000562], e: [0.01671123, -0.00004392], I: [-0.00001531, -0.01294668], L: [100.46457166, 35999.37244981], wbar: [102.93768193, 0.32327364], node: [0, 0] },
  },
  {
    id: 'mars', name: 'Mars', kind: 'planet', texture: 'mars', color: '#e07b4f', tagline: 'The Red Planet · Tallest volcano · Future human destination',
    radiusKm: 3389.5, mass: '6.42 × 10²³ kg (0.107 Earths)', gravity: 3.71, dayHours: 24.62, yearDays: 686.98, distanceAU: 1.524, eccentricity: 0.0934, tilt: 25.19,
    tempC: -63, tempNote: '−153 °C at the poles to +20 °C at the equator in summer', atmosphere: '95% carbon dioxide, 2.7% nitrogen, 1.6% argon. Surface pressure only 0.006 bar – 0.6% of Earth’s. Global dust storms.',
    moonCount: 2, atmo: { color: '#ffb088', intensity: 0.45, scale: 1.04 },
    description: 'Mars is a cold desert world whose rusty iron-oxide dust gives it the red colour. It hosts the Solar System’s tallest volcano (Olympus Mons, 21.9 km) and its deepest canyon system (Valles Marineris, 4,000 km long). Dry river valleys, deltas and minerals formed in water show that ancient Mars was warmer and wetter – making it the prime target in the search for past life. Rovers now explore its surface, and human missions are being planned.',
    facts: ['A Martian day ("sol") is 24 h 39 min – very similar to Earth’s.', 'Mars has seasons because its tilt (25.2°) is close to Earth’s.', 'Polar caps are made of water ice covered by frozen CO₂ (dry ice).', 'Mars lost most of its atmosphere after its magnetic field died ~4 billion years ago.', 'Ingenuity (2021) made the first powered flight on another planet.'],
    missions: ['Viking 1 & 2 landers (1976)', 'Pathfinder & Sojourner (1997)', 'Spirit & Opportunity rovers (2004)', 'Mars Reconnaissance Orbiter (2006– )', 'Curiosity rover (2012– )', 'MAVEN (2014– )', 'Mangalyaan – ISRO (2014–22)', 'InSight lander (2018–22)', 'Perseverance & Ingenuity (2021– )', 'Hope – UAE, Tianwen-1 & Zhurong – China (2021)'],
    interior: [
      { name: 'Core', fraction: 0.54, color: '#f5e4b0', desc: 'Liquid iron–sulfur core ~1,830 km radius (measured by InSight’s seismometer).' },
      { name: 'Mantle', fraction: 0.98, color: '#c25a2c', desc: 'Silicate mantle, now mostly inactive; last great volcanism ~ tens of Myr ago.' },
      { name: 'Crust', fraction: 1, color: '#d98a5c', desc: '24–72 km thick crust, thicker in the southern highlands.' },
    ],
    moons: [
      m('phobos', 'Phobos', 'mars', 11.1, 9376, 0.319, 'rockGrey', '#8a7f74', '1877 – Asaph Hall', 'A lumpy, dark, potato-shaped moon orbiting so close to Mars that it rises in the west and crosses the sky twice a day. Tidal forces are pulling it inward; in ~50 million years it will break apart into a ring or crash into Mars.', ['Orbits Mars 3 times per Martian day.', 'Stickney crater is 9 km wide – nearly half the moon’s size.', 'JAXA’s MMX mission plans to return a sample from Phobos.']),
      m('deimos', 'Deimos', 'mars', 6.2, 23463, 1.263, 'rockGrey', '#9a9088', '1877 – Asaph Hall', 'The smaller, outer moon of Mars – a smooth-looking, dust-covered body that may be a captured asteroid or debris from a giant impact on Mars.', ['From Mars, Deimos looks like a bright star.', 'Takes 30 hours to orbit Mars.']),
    ],
    elements: { a: [1.52371034, 0.00001847], e: [0.0933941, 0.00007882], I: [1.84969142, -0.00813131], L: [-4.55343205, 19140.30268499], wbar: [-23.94362959, 0.44441088], node: [49.55953891, -0.29257343] },
  },
  {
    id: 'jupiter', name: 'Jupiter', kind: 'planet', texture: 'jupiter', color: '#d9a977', tagline: 'King of planets · Great Red Spot · 97 known moons',
    radiusKm: 69911, mass: '1.898 × 10²⁷ kg (318 Earths)', gravity: 24.79, dayHours: 9.925, yearDays: 4332.6, distanceAU: 5.203, eccentricity: 0.0489, tilt: 3.13,
    tempC: -110, tempNote: '−110 °C at the cloud tops; core ≈ 24,000 °C', atmosphere: '~90% hydrogen, 10% helium, traces of methane, ammonia, water. Banded zones and belts, storms larger than Earth.',
    moonCount: 97, rings: { inner: 1.4, outer: 1.8, opacity: 0.12, color: '#c9b48f' }, atmo: { color: '#f0c9a0', intensity: 0.5, scale: 1.04 },
    description: 'Jupiter is a gas giant more than twice as massive as all other planets combined. Its striped clouds of ammonia race in alternating jet streams, and the Great Red Spot – an anticyclone wider than Earth – has raged for at least 190 years. Beneath the clouds, hydrogen is squeezed into a metallic liquid that powers the strongest planetary magnetic field in the Solar System. Its four Galilean moons – Io, Europa, Ganymede and Callisto – form a miniature planetary system.',
    facts: ['Jupiter spins fastest of all planets: a day lasts under 10 hours.', 'Its magnetosphere is the largest structure in the Solar System – it would appear bigger than the full Moon if visible.', 'Europa and Ganymede hide global oceans beneath their ice.', 'Jupiter’s gravity shields the inner planets by deflecting many comets.', 'Galileo discovered the four big moons in 1610 – proof that not everything orbits Earth.'],
    missions: ['Pioneer 10 & 11 (1973–74)', 'Voyager 1 & 2 (1979)', 'Galileo orbiter & probe (1995–2003)', 'Juno (2016– )', 'JUICE – ESA (arrives 2031)', 'Europa Clipper – NASA (arrives 2030)'],
    interior: [
      { name: 'Diluted core', fraction: 0.2, color: '#ffe6b0', desc: 'A "fuzzy" core of rock and ice mixed into metallic hydrogen (Juno discovery).' },
      { name: 'Metallic hydrogen', fraction: 0.78, color: '#c8b7d8', desc: 'Hydrogen compressed into an electrically conducting liquid – source of the magnetic field.' },
      { name: 'Liquid molecular H₂', fraction: 0.98, color: '#e3b98a', desc: 'Ordinary hydrogen–helium fluid that gradually becomes gas.' },
      { name: 'Cloud layers', fraction: 1, color: '#d9a977', desc: 'Ammonia, ammonium hydrosulfide and water clouds in bands.' },
    ],
    namedMoons: 'Inner group: Metis, Adrastea, Amalthea, Thebe · Galilean: Io, Europa, Ganymede, Callisto · Themisto · Himalia group: Leda, Himalia, Ersa, Pandia, Lysithea, Elara, Dia · Carpo group · Valetudo · Ananke group (Ananke, Euporie, Thelxinoe, Praxidike, Harpalyke, Iocaste…) · Carme group (Carme, Taygete, Kalyke, Chaldene, Erinome, Eukelade…) · Pasiphae group (Pasiphae, Sinope, Callirrhoe, Megaclite, Autonoe, Aoede…). Most of the outer irregulars are only a few km across and were captured from the asteroid belt.',
    moons: [
      m('metis', 'Metis', 'jupiter', 21.5, 128000, 0.295, 'rockGrey', '#8c8378', '1979 – Voyager 1', 'Innermost known moon of Jupiter, orbiting inside the main ring, which it helps to supply with dust.', ['Orbits faster than Jupiter rotates.']),
      m('amalthea', 'Amalthea', 'jupiter', 83.5, 181400, 0.498, 'rockBrown', '#b0634a', '1892 – E. E. Barnard', 'A reddish, irregular moon – the last to be discovered by direct visual observation. Its red colour comes from sulfur sprayed out by Io.', ['Shaped like a 250 × 146 km potato.', 'Source of the Amalthea Gossamer Ring.']),
      m('io', 'Io', 'jupiter', 1821.6, 421700, 1.769, 'io', '#e3c25a', '1610 – Galileo Galilei', 'The most volcanically active world in the Solar System, with hundreds of volcanoes spewing sulfur plumes up to 500 km high. Tidal flexing from Jupiter, Europa and Ganymede heats its interior like a squeezed stress ball.', ['Io’s surface is constantly repaved – it has no impact craters.', 'Lava temperatures exceed 1,600 °C.', 'Io’s 1:2:4 orbital resonance with Europa and Ganymede powers its volcanism.']),
      m('europa', 'Europa', 'jupiter', 1560.8, 671034, 3.551, 'europa', '#d8d1c4', '1610 – Galileo Galilei', 'An icy moon with a global ocean beneath a 15–25 km ice shell – holding twice as much water as all of Earth’s oceans. Reddish cracks crisscross its smooth surface. Europa is one of the most promising places to search for life beyond Earth.', ['Possible water plumes were seen by Hubble.', 'Europa Clipper will perform ~50 flybys starting 2030.', 'The ocean may be 60–150 km deep, in contact with a rocky seafloor.']),
      m('ganymede', 'Ganymede', 'jupiter', 2634.1, 1070412, 7.155, 'ice', '#a9a59a', '1610 – Galileo Galilei', 'The largest moon in the Solar System – bigger than planet Mercury – and the only moon with its own magnetic field. Its surface mixes dark cratered terrain with bright grooved regions; a salty ocean lies far beneath.', ['Diameter 5,268 km.', 'Target of ESA’s JUICE orbiter.', 'Has a thin oxygen atmosphere and auroras.']),
      m('callisto', 'Callisto', 'jupiter', 2410.3, 1882709, 16.689, 'rockGrey', '#7f7b74', '1610 – Galileo Galilei', 'The most heavily cratered object in the Solar System – an ancient, geologically dead surface 4 billion years old. Because it orbits outside Jupiter’s intense radiation belts, it is a candidate base for future human exploration.', ['Valhalla is a 3,800 km multi-ring impact basin.', 'May hide a subsurface ocean.']),
      m('himalia', 'Himalia', 'jupiter', 85, 11460000, 250.56, 'rockGrey', '#8f8a82', '1904 – C. D. Perrine', 'Largest of Jupiter’s irregular outer moons – probably a captured C-type asteroid – leading a family of moons on similar inclined orbits.', ['Orbit inclined 28° to Jupiter’s equator.']),
    ],
    elements: { a: [5.202887, -0.00011607], e: [0.04838624, -0.00013253], I: [1.30439695, -0.00183714], L: [34.39644051, 3034.74612775], wbar: [14.72847983, 0.21252668], node: [100.47390909, 0.20469106] },
  },
  {
    id: 'saturn', name: 'Saturn', kind: 'planet', texture: 'saturn', color: '#e8d2a0', tagline: 'Jewel of the Solar System · Spectacular rings · 274 moons',
    radiusKm: 58232, mass: '5.68 × 10²⁶ kg (95 Earths)', gravity: 10.44, dayHours: 10.656, yearDays: 10759.2, distanceAU: 9.537, eccentricity: 0.0565, tilt: 26.73,
    tempC: -140, tempNote: '−140 °C at the cloud tops', atmosphere: '96% hydrogen, 3% helium, traces of methane and ammonia. Winds reach 1,800 km/h. A hexagonal jet stream circles the north pole.',
    moonCount: 274, rings: { inner: 1.24, outer: 2.27, opacity: 1, color: '#e5d6b6' }, atmo: { color: '#f5e2b8', intensity: 0.5, scale: 1.04 },
    description: 'Saturn is the least dense planet – it would float in a big enough bathtub – and is famous for its magnificent ring system. The rings are made of billions of water-ice particles, from dust grains to house-sized boulders, spread 280,000 km wide yet in places only 10 m thick. Saturn has more confirmed moons than any other planet, including Titan, the only moon with a thick atmosphere, and Enceladus, which sprays water jets from a hidden ocean.',
    facts: ['Saturn’s rings may be only 100–400 million years old and are slowly raining onto the planet.', 'Its density (0.69 g/cm³) is less than water.', 'The Cassini Division is a 4,800 km gap carved by the moon Mimas’ gravity.', 'Cassini spent 13 years at Saturn and ended by diving into its atmosphere in 2017.', '128 new moons were announced in 2025, bringing the total to 274.'],
    missions: ['Pioneer 11 (1979)', 'Voyager 1 (1980) & Voyager 2 (1981)', 'Cassini–Huygens (2004–2017) – Huygens landed on Titan in 2005', 'Dragonfly rotorcraft to Titan (launch 2028)'],
    interior: [
      { name: 'Rock–ice core', fraction: 0.25, color: '#ffe4b5', desc: 'A core of 9–22 Earth masses, likely diffuse like Jupiter’s.' },
      { name: 'Metallic hydrogen', fraction: 0.55, color: '#d0c1e0', desc: 'A thinner metallic layer than Jupiter’s, giving a weaker, perfectly axis-aligned magnetic field.' },
      { name: 'Liquid hydrogen & helium', fraction: 0.98, color: '#e9cf9a', desc: 'Helium "rain" falling through hydrogen releases heat.' },
      { name: 'Cloud layers', fraction: 1, color: '#e8d2a0', desc: 'Pale ammonia haze over banded clouds.' },
    ],
    namedMoons: 'Ring shepherds & moonlets: Pan, Daphnis, Atlas, Prometheus, Pandora · Co-orbitals: Janus, Epimetheus · Major: Mimas, Enceladus, Tethys (Trojans Telesto & Calypso), Dione (Trojans Helene & Polydeuces), Rhea, Titan, Hyperion, Iapetus · Irregulars (Inuit, Gallic & Norse groups): Phoebe, Kiviuq, Ijiraq, Paaliaq, Albiorix, Siarnaq, Tarvos, Skathi, Ymir and >200 others – mostly tiny captured fragments.',
    moons: [
      m('mimas', 'Mimas', 'saturn', 198.2, 185539, 0.942, 'rockGrey', '#b8b5ae', '1789 – William Herschel', 'The "Death Star" moon: the 130 km Herschel crater dominates one side. In 2024, its wobble revealed a surprisingly young ocean beneath the ice.', ['Clears the Cassini Division via a 2:1 resonance.']),
      m('enceladus', 'Enceladus', 'saturn', 252.1, 237948, 1.37, 'ice', '#f4f6f8', '1789 – William Herschel', 'A dazzling white ice moon that shoots geysers of salty water, organics and silica from "tiger stripe" fractures at its south pole, feeding Saturn’s E ring. Its subsurface ocean is a top astrobiology target.', ['Reflects almost 100% of sunlight – the most reflective body known.', 'Cassini flew through the plumes and tasted hydrogen – food for microbes.']),
      m('tethys', 'Tethys', 'saturn', 531.1, 294619, 1.888, 'ice', '#dcdcd8', '1684 – G. D. Cassini', 'An icy moon almost entirely made of water ice, with the giant Odysseus crater and the 2,000 km Ithaca Chasma canyon.', ['Density ~0.98 g/cm³ – nearly pure ice.']),
      m('dione', 'Dione', 'saturn', 561.4, 377396, 2.737, 'pale', '#cfcfc9', '1684 – G. D. Cassini', 'A cratered ice moon streaked with bright "wispy" ice cliffs hundreds of metres high, possibly hiding an internal ocean.', ['Shares its orbit with two tiny Trojan moons.']),
      m('rhea', 'Rhea', 'saturn', 763.8, 527108, 4.518, 'rockGrey', '#c2c0ba', '1672 – G. D. Cassini', 'Saturn’s second-largest moon – a heavily cratered ice ball with a thin oxygen–CO₂ exosphere.', ['May possess a tenuous ring system (unconfirmed).']),
      m('titan', 'Titan', 'saturn', 2574.7, 1221870, 15.945, 'titan', '#d9a24a', '1655 – Christiaan Huygens', 'The only moon with a dense atmosphere (1.5 bar, mostly nitrogen with methane). Beneath its orange haze lie rivers, lakes and seas of liquid methane and ethane, dunes of organic sand and ice mountains. Huygens landed here in 2005 – the most distant landing ever.', ['Larger than Mercury.', 'Methane plays the role water plays on Earth: clouds, rain, lakes.', 'NASA’s Dragonfly drone will fly across Titan in the 2030s.']),
      m('hyperion', 'Hyperion', 'saturn', 135, 1481010, 21.28, 'rockBrown', '#b89f7a', '1848 – Bond & Lassell', 'A bizarre sponge-like moon that tumbles chaotically – its rotation is unpredictable. Extremely porous, with deep sharp-edged craters.', ['Largest known irregularly shaped moon.']),
      m('iapetus', 'Iapetus', 'saturn', 734.5, 3560820, 79.32, 'rockBrown', '#9e8a6e', '1671 – G. D. Cassini', 'The two-faced moon: one hemisphere is coal-black, the other snow-white, and a 20 km-high ridge runs along its equator like a walnut seam.', ['Orbits far out at 3.5 million km with a 15° inclination.']),
      m('phoebe', 'Phoebe', 'saturn', 106.5, 12929400, 550.56, 'rockGrey', '#6f6a63', '1899 – W. H. Pickering', 'A dark captured Kuiper-belt object orbiting backwards, whose dust forms the gigantic Phoebe ring and coats Iapetus’ leading face.', ['Retrograde orbit – it was captured, not born here.'], true),
    ],
    elements: { a: [9.53667594, -0.0012506], e: [0.05386179, -0.00050991], I: [2.48599187, 0.00193609], L: [49.95424423, 1222.49362201], wbar: [92.59887831, -0.41897216], node: [113.66242448, -0.28867794] },
  },
  {
    id: 'uranus', name: 'Uranus', kind: 'planet', texture: 'uranus', color: '#9fe3ea', tagline: 'Ice giant rolling on its side · Coldest atmosphere',
    radiusKm: 25362, mass: '8.68 × 10²⁵ kg (14.5 Earths)', gravity: 8.87, dayHours: -17.24, yearDays: 30688.5, distanceAU: 19.19, eccentricity: 0.0463, tilt: 97.77,
    tempC: -195, tempNote: 'Cloud tops −224 °C – the coldest planetary atmosphere', atmosphere: '83% hydrogen, 15% helium, 2% methane (absorbs red light → blue-green colour). Interior of water, ammonia and methane "ices".',
    moonCount: 28, rings: { inner: 1.6, outer: 2.0, opacity: 0.25, color: '#9fb6bf' }, atmo: { color: '#bdf3f7', intensity: 0.6, scale: 1.05 },
    description: 'Uranus is an ice giant tipped over by 98°, so it rolls around the Sun on its side – probably knocked over by a giant impact. Each pole gets 42 years of continuous sunlight followed by 42 years of darkness. Its featureless cyan haze hides a mantle of superionic water, ammonia and methane ices. Uranus has 13 narrow dark rings and 28 moons named after Shakespeare and Pope characters.',
    facts: ['Discovered by William Herschel in 1781 – the first planet found with a telescope.', 'Its magnetic field is tilted 59° from its spin axis and offset from the centre.', 'Uranus radiates almost no internal heat, unlike the other giants.', 'Only Voyager 2 has visited (1986); a flagship orbiter is NASA’s top-priority next mission.', 'Diamond rain may fall in its deep interior.'],
    missions: ['Voyager 2 flyby (January 1986)', 'Uranus Orbiter and Probe (proposed, 2030s)'],
    interior: [
      { name: 'Rocky core', fraction: 0.2, color: '#f6e7c1', desc: 'Small silicate–iron core about half an Earth mass.' },
      { name: 'Icy mantle', fraction: 0.8, color: '#5aa7c9', desc: 'Hot, dense fluid of water, ammonia and methane – a "water–ammonia ocean".' },
      { name: 'H₂/He/CH₄ atmosphere', fraction: 1, color: '#9fe3ea', desc: 'Gaseous envelope with methane clouds.' },
    ],
    namedMoons: 'Inner moons: Cordelia, Ophelia, Bianca, Cressida, Desdemona, Juliet, Portia, Rosalind, Cupid, Belinda, Perdita, Puck, Mab · Major: Miranda, Ariel, Umbriel, Titania, Oberon · Irregulars: Francisco, Caliban, Stephano, Trinculo, Sycorax, Margaret, Prospero, Setebos, Ferdinand · S/2023 U1 · (a 29th candidate was spotted by JWST in 2025).',
    moons: [
      m('miranda', 'Miranda', 'uranus', 235.8, 129390, 1.413, 'ice', '#d2d4d6', '1948 – Gerard Kuiper', 'A patchwork moon with the tallest cliff in the Solar System – Verona Rupes, up to 20 km high – and strange racetrack-shaped "coronae".', ['Looks as if it was shattered and reassembled.']),
      m('ariel', 'Ariel', 'uranus', 578.9, 191020, 2.52, 'pale', '#d8d6cf', '1851 – William Lassell', 'The brightest Uranian moon, with young valleys and canyons flooded by ice "lava" – possibly hiding an ocean.', ['Possible CO₂ ice from an internal ocean.']),
      m('umbriel', 'Umbriel', 'uranus', 584.7, 266300, 4.144, 'rockGrey', '#6f6f6f', '1851 – William Lassell', 'The darkest of Uranus’ major moons, ancient and heavily cratered, with a mysterious bright ring called Wunda.', ['Reflects only 16% of sunlight.']),
      m('titania', 'Titania', 'uranus', 788.4, 435910, 8.706, 'rockGrey', '#b6b1a8', '1787 – William Herschel', 'The largest moon of Uranus, marked by enormous fault canyons and possibly a thin CO₂ atmosphere.', ['Messina Chasma is 1,500 km long.']),
      m('oberon', 'Oberon', 'uranus', 761.4, 583520, 13.463, 'rockBrown', '#a09484', '1787 – William Herschel', 'The outermost major moon, with old cratered terrain and a mountain 11 km high seen on its limb by Voyager 2.', ['Named after the fairy king in A Midsummer Night’s Dream.']),
    ],
    elements: { a: [19.18916464, -0.00196176], e: [0.04725744, -0.00004397], I: [0.77263783, -0.00242939], L: [313.23810451, 428.48202785], wbar: [170.9542763, 0.40805281], node: [74.01692503, 0.04240589] },
  },
  {
    id: 'neptune', name: 'Neptune', kind: 'planet', texture: 'neptune', color: '#4f7bff', tagline: 'Windiest planet · Discovered by mathematics · Deep blue ice giant',
    radiusKm: 24622, mass: '1.02 × 10²⁶ kg (17 Earths)', gravity: 11.15, dayHours: 16.11, yearDays: 60182, distanceAU: 30.07, eccentricity: 0.0086, tilt: 28.32,
    tempC: -200, tempNote: '−201 °C at the cloud tops', atmosphere: '80% hydrogen, 19% helium, 1.5% methane. Supersonic winds up to 2,100 km/h – the fastest in the Solar System.',
    moonCount: 16, rings: { inner: 1.7, outer: 2.6, opacity: 0.15, color: '#8fa3d9' }, atmo: { color: '#6f9bff', intensity: 0.7, scale: 1.05 },
    description: 'Neptune is the most distant planet – a deep-blue ice giant with the fiercest winds known, dark storms like the Great Dark Spot, and bright methane cirrus clouds. It was the first planet located by mathematical prediction: Le Verrier and Adams computed its position from Uranus’ orbital wobbles, and it was found in 1846 within 1° of the prediction. Its largest moon, Triton, orbits backwards and is probably a captured Kuiper-belt dwarf planet.',
    facts: ['One Neptune year lasts 164.8 Earth years – it completed its first orbit since discovery in 2011.', 'Neptune radiates 2.6× more energy than it receives from the Sun.', 'Its five faint rings contain unusual clumps called arcs.', 'Triton has nitrogen geysers and is slowly spiralling inward toward destruction.', 'Neptune’s gravity shepherds the Kuiper belt; Pluto is in a 2:3 resonance with it.'],
    missions: ['Voyager 2 flyby (August 1989)', 'Neptune Odyssey / Trident (proposed)'],
    interior: [
      { name: 'Rocky core', fraction: 0.2, color: '#f6e7c1', desc: 'Iron–silicate core about 1.2 Earth masses.' },
      { name: 'Icy mantle', fraction: 0.8, color: '#3f6fbf', desc: 'Superionic water–ammonia–methane fluid; possibly diamond rain.' },
      { name: 'H₂/He/CH₄ atmosphere', fraction: 1, color: '#4f7bff', desc: 'Methane gives the vivid blue; storms and high-altitude clouds.' },
    ],
    namedMoons: 'Inner: Naiad, Thalassa, Despina, Galatea, Larissa, Hippocamp, Proteus · Triton (retrograde, captured) · Nereid · Irregulars: Halimede, Sao, Laomedeia, Psamathe, Neso, S/2002 N5, S/2021 N1.',
    moons: [
      m('proteus', 'Proteus', 'neptune', 210, 117647, 1.122, 'rockGrey', '#7a7873', '1989 – Voyager 2', 'A dark, box-shaped moon – about as large as a body can get without being pulled into a sphere by its own gravity.', ['Reflects only 10% of light.']),
      m('triton', 'Triton', 'neptune', 1353.4, 354759, 5.877, 'ice', '#d9cfc0', '1846 – William Lassell', 'The seventh-largest moon and the only big moon with a retrograde orbit – a captured Kuiper-belt object. Its young, cantaloupe-textured nitrogen-ice surface hosts erupting geysers, and it is one of the coldest places known (−235 °C).', ['Likely has a subsurface ocean.', 'Will be torn into a ring system in ~3.6 billion years.'], true),
      m('nereid', 'Nereid', 'neptune', 170, 5513787, 360.13, 'rockGrey', '#9c968d', '1949 – Gerard Kuiper', 'Has one of the most eccentric orbits of any moon (e = 0.75), swinging from 1.4 to 9.7 million km from Neptune – likely disturbed by Triton’s capture.', ['Takes almost one Earth year to orbit.']),
    ],
    elements: { a: [30.06992276, 0.00026291], e: [0.00859048, 0.00005105], I: [1.77004347, 0.00035372], L: [-55.12002969, 218.45945325], wbar: [44.96476227, -0.32241464], node: [131.78422574, -0.00508664] },
  },
  {
    id: 'pluto', name: 'Pluto', kind: 'dwarf', texture: 'pluto', color: '#d8b89a', tagline: 'Dwarf planet · Heart-shaped glacier · Binary with Charon',
    radiusKm: 1188.3, mass: '1.30 × 10²² kg (0.0022 Earths)', gravity: 0.62, dayHours: -153.3, yearDays: 90560, distanceAU: 39.48, eccentricity: 0.2488, tilt: 122.5,
    tempC: -229, tempNote: '−240 °C to −218 °C', atmosphere: 'Thin nitrogen with methane and carbon monoxide (≈ 1 Pa), with blue haze layers; it partly freezes onto the surface as Pluto recedes from the Sun.',
    moonCount: 5, atmo: { color: '#9fc5ff', intensity: 0.5, scale: 1.05 },
    description: 'Pluto, the best-known dwarf planet, orbits in the Kuiper belt on a tilted, eccentric path that sometimes brings it closer to the Sun than Neptune. New Horizons (2015) revealed a shockingly active world: the 1,000 km heart-shaped nitrogen glacier Sputnik Planitia, water-ice mountains as tall as the Rockies, possible cryovolcanoes and blue hazes. Pluto and its large moon Charon orbit a point in space between them, forming a true binary system.',
    facts: ['Reclassified as a dwarf planet in 2006 because it has not cleared its orbital neighbourhood.', 'Pluto is smaller than Earth’s Moon, with 1/6 of its mass.', 'From 1979–1999 Pluto was closer to the Sun than Neptune.', 'Pluto and Charon are mutually tidally locked – they always show each other the same face.', 'A Pluto year is 248 Earth years; it has not completed one orbit since discovery in 1930.'],
    missions: ['New Horizons flyby (14 July 2015)'],
    interior: [
      { name: 'Rocky core', fraction: 0.7, color: '#c69c6d', desc: 'Silicate rock core ~850 km in radius.' },
      { name: 'Water-ice mantle', fraction: 0.97, color: '#9fd3e6', desc: 'May include a liquid water ocean kept warm by radioactive decay and insulated by gas hydrates.' },
      { name: 'Ice crust', fraction: 1, color: '#e9dccd', desc: 'Nitrogen, methane and CO ices over water-ice bedrock.' },
    ],
    moons: [
      m('charon', 'Charon', 'pluto', 606, 19591, 6.387, 'rockGrey', '#a7a09a', '1978 – James Christy', 'Half the size of Pluto – the largest moon relative to its planet. Its reddish north pole "Mordor Macula" is coated with tholins made from methane escaping Pluto. A vast canyon system belts its equator.', ['Pluto–Charon barycentre lies outside Pluto.', 'Charon orbits in exactly one Pluto day (6.39 d).']),
      m('styx', 'Styx', 'pluto', 8, 42656, 20.16, 'rockGrey', '#bdbdbd', '2012 – Hubble', 'The smallest and faintest known moon of Pluto, only ~16 km long.', ['Tumbles chaotically.']),
      m('nix', 'Nix', 'pluto', 25, 48694, 24.85, 'ice', '#d9d9d9', '2005 – Hubble', 'A bright, elongated moon ~50 km long with a reddish spot, spinning chaotically.', ['Rotates once every 1.8 days.']),
      m('kerberos', 'Kerberos', 'pluto', 9.5, 57783, 32.17, 'rockGrey', '#8f8f8f', '2011 – Hubble', 'A tiny double-lobed moon between Nix and Hydra.', ['Two lobes 8 km and 5 km across.']),
      m('hydra', 'Hydra', 'pluto', 25, 64738, 38.2, 'ice', '#e0e0e0', '2005 – Hubble', 'Pluto’s outermost known moon, ~51 km long, with a very reflective water-ice surface.', ['Spins once every 10 hours – the fastest of Pluto’s moons.']),
    ],
    elements: { a: [39.48211675, -0.00031596], e: [0.2488273, 0.0000517], I: [17.14001206, 0.00004818], L: [238.92903833, 145.20780515], wbar: [224.06891629, -0.04062942], node: [110.30393684, -0.01183482] },
  },
];

export const ALL_BODIES: PlanetData[] = [SUN, ...PLANETS];
export const ALL_MOONS: MoonData[] = PLANETS.flatMap(p => p.moons);

export function getPlanet(id: string) { return ALL_BODIES.find(b => b.id === id); }
export function getMoon(id: string) { return ALL_MOONS.find(mo => mo.id === id); }
export function getBody(id: string): PlanetData | MoonData | undefined { return getPlanet(id) ?? getMoon(id); }
export function isPlanet(b: PlanetData | MoonData): b is PlanetData { return (b as PlanetData).kind !== undefined; }

export interface GlossaryEntry { term: string; keys: string[]; answer: string; mode?: string }
export const GLOSSARY: GlossaryEntry[] = [
  { term: 'Phases of the Moon', keys: ['phase', 'phases', 'crescent', 'gibbous', 'waxing', 'waning', 'full moon', 'new moon', 'quarter'], mode: 'phases', answer: 'The Moon makes no light of its own – we see the half lit by the Sun. As the Moon orbits Earth every 29.5 days, we view different fractions of that lit half: New Moon (between Earth and Sun, dark side toward us) → Waxing Crescent → First Quarter (half lit, right side in the northern hemisphere) → Waxing Gibbous → Full Moon (Earth between Sun and Moon) → Waning Gibbous → Third Quarter → Waning Crescent. The shadow line on the Moon is the terminator, NOT Earth’s shadow. Open the Moon Phases lab to scrub through a lunar month.' },
  { term: 'Solar eclipse', keys: ['solar eclipse', 'eclipse of the sun', 'totality', 'annular', 'umbra', 'penumbra', 'corona visible', 'eclipse'], mode: 'eclipse', answer: 'A solar eclipse happens at New Moon when the Moon passes exactly between the Sun and Earth and its shadow falls on Earth. Inside the dark central shadow (umbra) observers see a total eclipse and the Sun’s corona; in the lighter penumbra they see a partial eclipse. When the Moon is near apogee it looks slightly smaller than the Sun and leaves a bright "ring of fire" – an annular eclipse (antumbra). Totality lasts at most ~7.5 minutes along a path ~100–270 km wide.' },
  { term: 'Lunar eclipse', keys: ['lunar eclipse', 'blood moon', 'eclipse of the moon', 'red moon', 'lunar', 'moon red', 'moon turn red', 'moon look red'], mode: 'eclipse', answer: 'A lunar eclipse happens at Full Moon when Earth passes between the Sun and Moon and the Moon moves through Earth’s shadow. In the umbra the Moon turns coppery red because Earth’s atmosphere refracts and filters sunlight – all the world’s sunrises and sunsets projected onto the Moon. Lunar eclipses are visible from the whole night side of Earth and can last over 100 minutes of totality.' },
  { term: 'Why isn’t there an eclipse every month?', keys: ['every month', 'why not eclipse', 'inclined', 'inclination', 'nodes', 'node', 'eclipse season'], mode: 'eclipse', answer: 'The Moon’s orbit is tilted 5.1° to Earth’s orbit (the ecliptic). Most months the New or Full Moon passes above or below the Sun–Earth line, so no shadow lands on Earth or the Moon. Eclipses occur only when the alignment happens near the two points where the orbits cross – the nodes – roughly every 6 months during "eclipse seasons". Use the node-alignment slider in the Moon Phases lab to see it.' },
  { term: 'Solar wind', keys: ['solar wind', 'wind', 'plasma', 'charged particles'], mode: 'magnetosphere', answer: 'The solar wind is a continuous stream of charged particles (mostly protons and electrons) escaping the Sun’s million-degree corona at 300–800 km/s. It carries the Sun’s magnetic field through the Solar System, shapes comet tails, erodes unprotected atmospheres (as happened to Mars) and inflates the heliosphere – the bubble that Voyager 1 left in 2012.' },
  { term: 'Earth’s magnetosphere', keys: ['magnetosphere', 'magnetic field', 'magnetopause', 'bow shock', 'magnetotail', 'van allen', 'radiation belt'], mode: 'magnetosphere', answer: 'Earth’s liquid-iron outer core acts as a dynamo, generating a magnetic field that extends into space as the magnetosphere. The solar wind compresses it on the day side (magnetopause ~10 Earth radii away, behind a bow shock) and stretches it into a long magnetotail on the night side. Trapped particles form the Van Allen radiation belts. The field deflects most solar wind, protecting our atmosphere and life.' },
  { term: 'Auroras', keys: ['aurora', 'auroras', 'northern lights', 'southern lights', 'borealis', 'australis'], mode: 'magnetosphere', answer: 'Auroras occur when energetic electrons guided by Earth’s magnetic field lines rain into the upper atmosphere near the poles (the auroral ovals at ~65–75° latitude). They excite oxygen (green at 100–150 km, red above 200 km) and nitrogen (blue/purple). During geomagnetic storms triggered by coronal mass ejections, auroras expand toward the equator.' },
  { term: 'Why Pluto is a dwarf planet', keys: ['why is pluto', 'dwarf planet', 'not a planet', 'demoted', 'reclassified'], answer: 'In 2006 the IAU defined a planet as a body that (1) orbits the Sun, (2) is massive enough to be round, and (3) has cleared its orbital neighbourhood. Pluto meets the first two but shares the Kuiper belt with many similar bodies, so it became a "dwarf planet" alongside Ceres, Eris, Haumea and Makemake. Eris, discovered in 2005, is even more massive than Pluto, which forced the question.' },
  { term: 'Asteroid belt', keys: ['asteroid', 'asteroids', 'belt', 'ceres', 'vesta'], answer: 'The main asteroid belt lies between Mars and Jupiter (2.2–3.3 AU). It holds over a million rocky bodies larger than 1 km, but their total mass is only ~4% of the Moon’s – mostly in Ceres, Vesta, Pallas and Hygiea. Jupiter’s gravity prevented them from forming a planet. The belt is so empty that spacecraft cross it without special manoeuvres.' },
  { term: 'Kuiper belt & Oort cloud', keys: ['kuiper', 'oort', 'trans-neptunian', 'tno', 'comets', 'comet'], answer: 'Beyond Neptune (30–50 AU) lies the Kuiper belt, a disc of icy bodies including Pluto, Eris, Haumea, Makemake and Arrokoth – leftovers from planet formation and the source of short-period comets. Much farther out (2,000–100,000 AU) the spherical Oort cloud holds trillions of icy nuclei; passing stars nudge some inward as long-period comets.' },
  { term: 'Seasons', keys: ['season', 'seasons', 'solstice', 'equinox', 'axial tilt', 'summer', 'winter'], mode: 'seasons', answer: 'Seasons are caused by Earth’s 23.4° axial tilt, NOT by its distance from the Sun (Earth is actually closest in early January). When a hemisphere tilts toward the Sun it receives more direct, longer sunlight – summer. Six months later it tilts away – winter. At the equinoxes (March & September) both hemispheres get equal light. Open the Seasons lab to explore day length at any latitude.' },
  { term: 'Tidal locking', keys: ['tidal lock', 'tidally locked', 'same face', 'far side', 'dark side'], answer: 'Tidal locking happens when gravitational tides slow a body’s spin until it rotates once per orbit, keeping one face toward its partner. The Moon is locked to Earth, so we only ever see the near side (there is no permanent "dark side" – the far side gets equal sunlight). Most large moons are tidally locked to their planets; Pluto and Charon are locked to each other.' },
  { term: 'Astronomical Unit (AU)', keys: ['au ', 'astronomical unit', 'light year', 'light-year', 'how far is', 'distance unit'], answer: 'One astronomical unit (AU) is the average Earth–Sun distance: 149,597,871 km (about 8.3 light-minutes). Neptune orbits at 30 AU, the Kuiper belt at 30–50 AU, Voyager 1 is beyond 160 AU, and the nearest star, Proxima Centauri, is 268,000 AU (4.24 light-years) away.' },
  { term: 'Habitable zone', keys: ['habitable', 'goldilocks', 'life', 'alien', 'liquid water'], answer: 'The habitable (Goldilocks) zone is the range of distances where a planet could keep liquid water on its surface. In our Solar System it spans roughly 0.95–1.7 AU – Earth sits comfortably inside, Mars at its outer edge. Yet the best places to look for life may be outside it: subsurface oceans on Europa, Enceladus and Titan are kept liquid by tidal heating.' },
  { term: 'Retrograde rotation', keys: ['retrograde', 'backwards', 'spins backward', 'rotates backward'], answer: 'Most planets spin counter-clockwise seen from above the north pole – the same direction they orbit. Venus spins backwards (retrograde) very slowly, Uranus is tipped 98° and rolls on its side, and Pluto’s axis is tilted 122°. Giant impacts or tidal/atmospheric torques early in their history are the leading explanations.' },
  { term: 'Great Red Spot', keys: ['red spot', 'storm', 'great red'], answer: 'Jupiter’s Great Red Spot is a giant anticyclonic storm about 16,000 km wide – bigger than Earth – with winds of 430 km/h. It has been observed since at least 1831 (possibly 1665) and has been shrinking for a century. Juno found it extends ~500 km deep into the atmosphere.' },
  { term: 'Saturn’s rings', keys: ['ring', 'rings', 'cassini division', 'why does saturn'], answer: 'Saturn’s rings are made of ~99% water ice particles from dust grains to house-sized chunks, orbiting in a disc 280,000 km wide but mostly only ~10 m thick. They are labelled D, C, B, A, F, G, E outward; the Cassini Division separates A and B. They may be the remains of a shattered moon or comet, are possibly only ~100–400 million years old, and are slowly raining onto the planet. All four giant planets have rings, but only Saturn’s are bright.' },
  { term: 'Sunspots & the solar cycle', keys: ['sunspot', 'sunspots', 'solar cycle', 'solar flare', 'flare', 'cme', 'coronal mass ejection', 'solar storm', 'space weather'], mode: 'magnetosphere', answer: 'Sunspots are cooler (≈3,800 °C), darker patches where intense magnetic fields choke off convection. Their number rises and falls over an ~11-year cycle. Twisted magnetic fields above active regions can snap, launching solar flares (bursts of X-rays) and coronal mass ejections (billions of tonnes of plasma). When a CME hits Earth it triggers geomagnetic storms, bright auroras, and can disrupt satellites and power grids – "space weather".' },
  { term: 'Formation of the Solar System', keys: ['formation', 'formed', 'how old', 'nebula', 'origin', 'born', 'age'], answer: 'The Solar System formed 4.57 billion years ago from a collapsing cloud of gas and dust (the solar nebula). Most mass fell into the centre to form the Sun; the rest flattened into a spinning protoplanetary disc. Rocky planets grew close in where only metals and silicates could condense; beyond the "frost line" ices allowed giant cores to form and capture gas. Leftover debris became asteroids, comets and the Kuiper belt.' },
  { term: 'Gravity & orbits', keys: ['orbit', 'orbits', 'kepler', 'gravity', 'ellipse', 'eccentric', 'perihelion', 'aphelion'], answer: 'Planets move on ellipses with the Sun at one focus (Kepler’s 1st law), sweep equal areas in equal times – faster near perihelion (2nd law) – and have orbital periods squared proportional to their distance cubed (3rd law: P² = a³ in years and AU). Newton showed all three follow from gravity falling off as 1/r². X Solar computes real positions from JPL Keplerian elements, so planet positions match the actual sky for the displayed date.' },
];

export interface QuizQ { q: string; options: string[]; answer: number; explain: string }
export const QUIZ: QuizQ[] = [
  { q: 'What causes the phases of the Moon?', options: ['Earth’s shadow falling on the Moon', 'We see different amounts of the Moon’s sunlit half as it orbits Earth', 'Clouds on the Moon', 'The Moon changing shape'], answer: 1, explain: 'Half the Moon is always lit by the Sun; its orbit changes how much of that half faces Earth. Earth’s shadow only matters during lunar eclipses.' },
  { q: 'A solar eclipse can only occur at which Moon phase?', options: ['Full Moon', 'First Quarter', 'New Moon', 'Waning Gibbous'], answer: 2, explain: 'The Moon must lie between the Sun and Earth – the New Moon position.' },
  { q: 'Why don’t we get eclipses every month?', options: ['The Moon is too small', 'The Moon’s orbit is tilted ~5° to Earth’s orbit', 'The Sun moves too fast', 'Earth’s rotation is too slow'], answer: 1, explain: 'Most months the Moon passes above or below the Sun–Earth line; eclipses need alignment near the orbital nodes.' },
  { q: 'Which planet is the hottest?', options: ['Mercury', 'Venus', 'Mars', 'Jupiter'], answer: 1, explain: 'Venus’ thick CO₂ atmosphere traps heat – a runaway greenhouse effect – making it hotter than Mercury despite being farther from the Sun.' },
  { q: 'Which is the largest moon in the Solar System?', options: ['Titan', 'The Moon', 'Ganymede', 'Europa'], answer: 2, explain: 'Ganymede (5,268 km across) is larger than the planet Mercury.' },
  { q: 'What protects Earth from most of the solar wind?', options: ['The ozone layer', 'The Moon', 'Earth’s magnetic field (magnetosphere)', 'Clouds'], answer: 2, explain: 'The geomagnetic field deflects charged particles; some are funnelled to the poles, creating auroras.' },
  { q: 'Why is Pluto classified as a dwarf planet?', options: ['It is too cold', 'It has no moons', 'It has not cleared its orbital neighbourhood', 'It is not round'], answer: 2, explain: 'Pluto shares the Kuiper belt with many similar objects, failing the third IAU criterion.' },
  { q: 'What causes Earth’s seasons?', options: ['Earth’s changing distance from the Sun', 'Earth’s 23.4° axial tilt', 'The Moon’s gravity', 'Solar flares'], answer: 1, explain: 'The tilt changes how directly sunlight strikes each hemisphere through the year; Earth is actually closest to the Sun in January.' },
  { q: 'Which planet rotates on its side with a tilt of about 98°?', options: ['Neptune', 'Saturn', 'Uranus', 'Mars'], answer: 2, explain: 'Uranus was probably knocked over by a giant impact; each pole gets 42 years of sunlight.' },
  { q: 'During a total lunar eclipse the Moon looks red because…', options: ['It heats up', 'Earth’s atmosphere refracts red sunlight into the shadow', 'Mars is nearby', 'The Moon’s surface is red'], answer: 1, explain: 'Blue light scatters away in Earth’s atmosphere; red light bends into the umbra – like projecting all Earth’s sunsets onto the Moon.' },
  { q: 'How long does sunlight take to reach Earth?', options: ['8 seconds', '8 minutes', '8 hours', '8 days'], answer: 1, explain: 'Light covers the 150-million-km (1 AU) distance in about 8 minutes 20 seconds.' },
  { q: 'Which planet has the most confirmed moons?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 1, explain: 'Saturn leads with 274 confirmed moons after 128 were announced in 2025; Jupiter has 97.' },
  { q: 'The Moon always shows the same face to Earth because…', options: ['It does not rotate', 'It is tidally locked – it rotates once per orbit', 'Earth’s shadow hides the other side', 'It is flat'], answer: 1, explain: 'Tidal forces slowed the Moon’s spin until its rotation period equals its 27.3-day orbital period.' },
  { q: 'What is Saturn’s ring system mostly made of?', options: ['Rock and metal', 'Gas', 'Water ice', 'Diamond'], answer: 2, explain: 'About 99% water ice particles ranging from dust to house-sized boulders.' },
  { q: 'Which moon is the most volcanically active body in the Solar System?', options: ['Europa', 'Io', 'Enceladus', 'Triton'], answer: 1, explain: 'Tidal flexing by Jupiter and its sister moons keeps Io’s interior molten, powering hundreds of volcanoes.' },
];
