import { ALL_BODIES, ALL_MOONS, GLOSSARY, getPlanet, getBody, isPlanet, type PlanetData, type MoonData } from '../data/bodies';

export interface Answer { title: string; text: string; mode?: string; bodyId?: string }

const MOON_G: Record<string, number> = { moon: 1.62, io: 1.796, europa: 1.314, ganymede: 1.428, callisto: 1.235, titan: 1.352, triton: 0.779, charon: 0.288, enceladus: 0.113, rhea: 0.264, iapetus: 0.223, dione: 0.232, tethys: 0.146, mimas: 0.064, titania: 0.379, oberon: 0.346, ariel: 0.269, umbriel: 0.2, miranda: 0.079, phobos: 0.0057, deimos: 0.003, hyperion: 0.02, proteus: 0.07, amalthea: 0.02 };
const fmt = (n: number, d = 0) => n.toLocaleString(undefined, { maximumFractionDigits: d });
const KM_AU = 149597871;

function findBody(q: string): PlanetData | MoonData | undefined {
  // longest names first to avoid "io" matching inside other words
  const candidates = [...ALL_BODIES, ...ALL_MOONS].map(b => ({ b, n: b.name.toLowerCase().replace('the ', '') })).sort((a, b) => b.n.length - a.n.length);
  for (const c of candidates) {
    if (c.n === 'io') { if (/\bio\b/.test(q)) return c.b; continue; }
    if (c.n === 'moon') continue;
    if (q.includes(c.n)) { if (c.b.id === 'earth' && /\bmoon\b/.test(q) && !/moons/.test(q)) return getBody('moon'); return c.b; }
  }
  if (/\b(the )?moon\b/.test(q) && !/moons/.test(q)) return getBody('moon');
  return undefined;
}

function dayText(b: PlanetData) {
  const h = Math.abs(b.dayHours); const retro = b.dayHours < 0 ? ' It rotates backwards (retrograde).' : '';
  if (h < 48) return `${b.name} rotates once every ${h.toFixed(2)} hours.${retro}`;
  return `${b.name} rotates once every ${(h / 24).toFixed(1)} Earth days (${fmt(h)} hours).${retro}`;
}
function yearText(b: PlanetData) {
  if (b.id === 'sun') return 'The Sun orbits the centre of the Milky Way once every ~230 million years at about 220 km/s.';
  const y = b.yearDays / 365.25;
  return `${b.name} takes ${fmt(b.yearDays, 1)} Earth days to orbit the Sun${y > 1.5 ? ` – about ${y.toFixed(1)} Earth years` : ''}. Its orbit has eccentricity ${b.eccentricity} and is inclined ${b.elements ? b.elements.I[0].toFixed(1) : 0}° to the ecliptic.`;
}

export function ask(raw: string, ctxId?: string | null): Answer {
  const q = raw.toLowerCase().trim();
  if (!q) return { title: 'Ask me anything', text: 'Try: "How far is Mars from the Sun?", "Why does the Moon have phases?", "How many moons does Saturn have?" or "What causes auroras?"' };
  let body = findBody(q);
  const topical = /(how far|distance|how big|size|diameter|radius|mass|heavy|gravity|weigh|\bday\b|rotat|spin|year|orbit|temperature|hot|cold|atmosphere|air|breathe|ring|inside|interior|core|made of|layers|mission|spacecraft|probe|rover|visited|moons|satellite|fact|tell me|life|water|habitable|why is .* (red|blue|yellow|green)|what colou?r)/.test(q);
  // concept questions (phases, eclipses, solar wind, seasons…) take priority over body dossiers
  let best: { score: number; g: typeof GLOSSARY[number] } | null = null;
  for (const g of GLOSSARY) {
    let score = 0; for (const k of g.keys) if (q.includes(k)) score += k.length;
    if (score > 0 && (!best || score > best.score)) best = { score, g };
  }
  const metric = /(how far|distance|how big|size|diameter|radius|mass|gravity|weigh|temperature|how hot|how cold|\bday\b|rotat|\byear\b|atmosphere|moons|inside|interior|mission|discover)/.test(q);
  const bodyName = body ? body.name.toLowerCase().replace('the ', '') : '';
  const keyNamesBody = !!best && !!body && best.g.keys.some(k => q.includes(k) && k.includes(bodyName));
  if (best && best.score >= 5 && (!body || keyNamesBody || (!metric && ['moon', 'earth', 'sun'].includes(body.id)))) return { title: best.g.term, text: best.g.answer, mode: best.g.mode };
  if (!body && ctxId && topical && !/(moon phases|eclipse|solar wind|aurora|season|magnet)/.test(q)) body = getBody(ctxId);

  if (body) {
    const name = body.name; const id = body.id;
    if (isPlanet(body)) {
      const b = body;
      if (/how many moons|moons does|number of moons|satellites|moons/.test(q) && !/the moon\b/.test(q)) {
        return { title: `Moons of ${name}`, text: b.moonCount === 0 ? `${name} has no moons.${b.id === 'mercury' || b.id === 'venus' ? ' Being so close to the Sun, any moon would have been pulled away or destabilised by solar tides.' : ''}` : `${name} has ${b.moonCount} confirmed moon${b.moonCount > 1 ? 's' : ''}. ${b.moons.length ? 'Major moons shown in X Solar: ' + b.moons.map(mo => mo.name).join(', ') + '.' : ''}${b.namedMoons ? '\n\nAll named moons: ' + b.namedMoons : ''}`, bodyId: id };
      }
      if (/how far|distance|km from|how many au|light.?minutes/.test(q)) {
        if (b.id === 'sun') return { title: 'Distance to the Sun', text: `The Sun is 1 AU (149.6 million km) from Earth on average. Light takes 8 min 20 s to make the trip. From Mercury it is 0.39 AU, from Neptune 30 AU and from Pluto ~39.5 AU.`, bodyId: id };
        return { title: `${name} – distance from the Sun`, text: `${name} orbits at an average distance of ${b.distanceAU} AU = ${fmt(b.distanceAU * KM_AU / 1e6)} million km. Sunlight takes ${fmt(b.distanceAU * 8.317, 1)} minutes to reach it. Because its orbit is an ellipse (e = ${b.eccentricity}), the distance varies between ${fmt(b.distanceAU * (1 - b.eccentricity), 3)} and ${fmt(b.distanceAU * (1 + b.eccentricity), 3)} AU.${b.id !== 'earth' ? ` Its distance from Earth changes constantly – from about ${fmt(Math.abs(b.distanceAU - 1) * KM_AU / 1e6)} to ${fmt((b.distanceAU + 1) * KM_AU / 1e6)} million km.` : ''}`, bodyId: id };
      }
      if (/how big|size|diameter|radius|large|small/.test(q)) {
        const ratio = b.radiusKm / 6371;
        return { title: `Size of ${name}`, text: `${name} has a radius of ${fmt(b.radiusKm)} km (diameter ${fmt(b.radiusKm * 2)} km) – ${ratio >= 1 ? `${ratio.toFixed(ratio > 5 ? 0 : 2)} times Earth's radius` : `${(ratio * 100).toFixed(0)}% of Earth's radius`}. ${ratio > 1 ? `About ${fmt(Math.pow(ratio, 3))} Earths would fit inside it by volume.` : `Its volume is about ${(Math.pow(ratio, 3) * 100).toFixed(1)}% of Earth's.`}`, bodyId: id };
      }
      if (/mass|heavy|weigh(?!t)/.test(q) && !/gravity/.test(q)) return { title: `Mass of ${name}`, text: `${name} has a mass of ${b.mass}.`, bodyId: id };
      if (/gravity|weight|jump/.test(q)) {
        const g = b.gravity / 9.81;
        return { title: `Gravity on ${name}`, text: `Surface gravity on ${name} is ${b.gravity} m/s² – ${g.toFixed(2)}× Earth's. A 50 kg student would feel like ${fmt(50 * g, 1)} kg there, and a 1 m jump on Earth would reach about ${(1 / g).toFixed(1)} m.${b.kind === 'planet' && b.radiusKm > 20000 ? ' (Gas giants have no solid surface – this is the value at the 1-bar cloud level.)' : ''}`, bodyId: id };
      }
      if (/\bday\b|rotat|spin|how long is a day/.test(q)) return { title: `A day on ${name}`, text: dayText(b) + (b.id === 'mercury' ? ' Because of its 3:2 spin–orbit resonance a full solar day (sunrise to sunrise) lasts 176 Earth days.' : b.id === 'venus' ? ' A Venusian day (243 d) is longer than its year (225 d)!' : ''), bodyId: id };
      if (/year|orbit|revolve|period|how long.*(go|travel) around/.test(q)) return { title: `A year on ${name}`, text: yearText(b), bodyId: id };
      if (/temperature|hot|cold|warm|freez/.test(q)) return { title: `Temperature on ${name}`, text: `Mean temperature: ${b.tempC > 1000 ? fmt(b.tempC) : b.tempC} °C. ${b.tempNote}.${b.id === 'venus' ? ' Venus is hotter than Mercury because its thick CO₂ atmosphere traps heat (runaway greenhouse effect).' : ''}`, bodyId: id };
      if (/atmosphere|air|breathe|gas|sky|cloud/.test(q)) return { title: `Atmosphere of ${name}`, text: b.atmosphere, bodyId: id };
      if (/ring/.test(q)) return { title: `Rings of ${name}`, text: b.rings ? (b.id === 'saturn' ? 'Saturn has the brightest ring system: billions of water-ice particles spanning 280,000 km but only ~10 m thick, divided into the D, C, B, A, F, G and E rings. The Cassini Division is a 4,800 km gap sculpted by the moon Mimas.' : `${name} has a faint ring system of dark dust and rocky particles – far thinner and darker than Saturn's. ${b.id === 'uranus' ? 'Its 13 narrow rings were discovered in 1977 when they blocked a star.' : b.id === 'neptune' ? 'Its 5 rings contain clumpy arcs named Liberté, Égalité, Fraternité and Courage.' : 'Jupiter\u2019s rings are made of dust knocked off its small inner moons.'}`) : `${name} has no rings.`, bodyId: id };
      if (/inside|interior|core|made of|layers|structure|composition/.test(q)) return { title: `Inside ${name}`, text: b.interior.map(l => `• ${l.name} (to ${(l.fraction * 100).toFixed(0)}% of radius): ${l.desc}`).join('\n') + '\n\nOpen the Planet Lab and switch on "Interior cutaway" to see it in 3D.', bodyId: id, mode: 'lab' };
      if (/mission|spacecraft|probe|rover|visited|explore|lander|orbiter/.test(q)) return { title: `Missions to ${name}`, text: b.missions.map(m => '• ' + m).join('\n'), bodyId: id };
      if (/life|alive|living|habitable|water|ocean/.test(q)) return { title: `Life & water – ${name}`, text: b.id === 'earth' ? 'Earth is the only world known to host life. Liquid water, a protective atmosphere and magnetic field, plate tectonics and a stable climate all contribute.' : b.id === 'mars' ? 'No life has been found on Mars, but ancient river deltas, lake beds and clay minerals prove liquid water once flowed there. Perseverance is caching samples that may hold fossil microbes. Water ice remains at the poles and underground.' : b.id === 'venus' ? 'Venus\u2019 surface (464 °C, 92 bar, acid clouds) is hostile, but temperatures 50 km up in the clouds are Earth-like, and a disputed detection of phosphine in 2020 renewed interest in possible airborne microbes.' : b.kind === 'planet' && b.radiusKm > 20000 ? `${name} itself is not habitable – no surface, crushing pressures – but its icy moons (${b.moons.filter(mo => /ocean/.test(mo.description)).map(mo => mo.name).join(', ') || 'several'}) hide subsurface oceans that are prime targets in the search for life.` : `${name} is far too ${b.tempC > 100 ? 'hot' : 'cold'} and airless for life as we know it.`, bodyId: id };
      if (/why.*(red|colour|color)|what colou?r|why is .* (blue|red|yellow|green)/.test(q)) return { title: `Colour of ${name}`, text: b.id === 'mars' ? 'Mars is red because its surface dust is rich in iron oxide – rust. Fine dust suspended in the atmosphere also tints the sky butterscotch-pink.' : b.id === 'neptune' || b.id === 'uranus' ? `${name} looks blue because methane in its atmosphere absorbs red light and reflects blue. Neptune\u2019s deeper blue comes from an extra, still-debated haze component.` : b.id === 'earth' ? 'Earth is the "Blue Marble": oceans cover 71% of it and the atmosphere scatters blue light (Rayleigh scattering).' : b.id === 'jupiter' ? 'Jupiter\u2019s bands are ammonia clouds; the browns, oranges and reds come from phosphorus, sulfur and hydrocarbon compounds brought up from below – the exact "chromophores" are still debated.' : b.id === 'sun' ? 'The Sun is actually white – it emits all colours nearly equally. It looks yellow or orange from Earth because the atmosphere scatters blue light away, especially near the horizon.' : `${name}\u2019s colour comes from its surface materials: ${b.atmosphere.split('.')[0].toLowerCase()}.`, bodyId: id };
      return { title: name, text: `${b.description}\n\nDid you know?\n${b.facts.slice(0, 3).map(f => '• ' + f).join('\n')}`, bodyId: id };
    }
    const mo = body; const parent = getPlanet(mo.parent)!;
    if (/how far|distance|orbit|period|how long/.test(q)) return { title: `${name}\u2019s orbit`, text: `${name} orbits ${parent.name} at an average distance of ${fmt(mo.distanceKm)} km (${(mo.distanceKm / parent.radiusKm).toFixed(1)} ${parent.name} radii) once every ${mo.periodDays < 1 ? fmt(mo.periodDays * 24, 1) + ' hours' : fmt(mo.periodDays, 2) + ' days'}.${mo.retrograde ? ' It moves backwards (retrograde) compared with its planet\u2019s rotation – a sign it was captured.' : ''}`, bodyId: id };
    if (/how big|size|diameter|radius/.test(q)) return { title: `Size of ${name}`, text: `${name} has a mean radius of ${fmt(mo.radiusKm)} km (diameter ${fmt(mo.radiusKm * 2)} km) – ${(mo.radiusKm / 1737.4 * 100).toFixed(0)}% the size of Earth\u2019s Moon${mo.radiusKm > 2439 ? ' and larger than the planet Mercury' : ''}.`, bodyId: id };
    if (/discover|found|who/.test(q)) return { title: `Discovery of ${name}`, text: `${name} was discovered in ${mo.discovered}.`, bodyId: id };
    if (/gravity|weigh|jump|mass/.test(q)) { const g = MOON_G[mo.id]; return { title: `Gravity on ${name}`, text: g ? `Surface gravity on ${name} is about ${g} m/s² – ${(g / 9.81 * 100).toFixed(g < 0.1 ? 2 : 0)}% of Earth's. A 50 kg student would feel like ${(50 * g / 9.81).toFixed(g < 0.1 ? 2 : 1)} kg there.` : `${name} is too small for a precise gravity measurement, but with a radius of only ${fmt(mo.radiusKm)} km its gravity is a tiny fraction of Earth's – you could almost jump into orbit.`, bodyId: id }; }
    if (/temperature|hot|cold/.test(q)) return { title: `Temperature on ${name}`, text: mo.id === 'moon' ? 'The Moon swings from about +127 °C in daylight to −173 °C at night, with permanently shadowed polar craters below −230 °C.' : mo.id === 'io' ? 'Io’s surface averages −130 °C, yet its lava lakes exceed 1,600 °C.' : mo.id === 'titan' ? 'Titan is a frigid −179 °C – cold enough for methane to rain and pool into lakes.' : mo.id === 'triton' ? 'Triton is one of the coldest places known: −235 °C.' : `${name} orbits far from the Sun with no significant atmosphere, so its surface stays far below freezing – typically ${parent.id === 'jupiter' ? '−140 to −160 °C' : parent.id === 'saturn' ? '−180 to −200 °C' : parent.id === 'mars' ? '−40 to −110 °C' : '−200 to −235 °C'}.`, bodyId: id };
    if (/atmosphere|air|breathe/.test(q)) return { title: `Atmosphere of ${name}`, text: mo.id === 'titan' ? 'Titan has a thick nitrogen atmosphere (1.5 bar at the surface, denser than Earth’s) with ~5% methane and orange organic haze.' : mo.id === 'triton' ? 'Triton has a thin nitrogen atmosphere (~1.4 Pa) with seasonal geysers.' : mo.id === 'io' ? 'Io has a patchy sulfur-dioxide atmosphere fed by its volcanoes, collapsing every night when the gas freezes.' : mo.id === 'ganymede' || mo.id === 'europa' || mo.id === 'callisto' ? `${name} has only a tenuous oxygen exosphere – far too thin to breathe.` : `${name} has no meaningful atmosphere – essentially airless.`, bodyId: id };
    return { title: `${name} – moon of ${parent.name}`, text: `${mo.description}\n\n${mo.facts.map(f => '• ' + f).join('\n')}\n\nDiscovered: ${mo.discovered}.`, bodyId: id };
  }

  if (best) return { title: best.g.term, text: best.g.answer, mode: best.g.mode };
  if (/how many planets|planets are there|list.*planets|name.*planets/.test(q)) return { title: 'The planets', text: 'There are 8 planets: Mercury, Venus, Earth, Mars (rocky inner planets), Jupiter, Saturn (gas giants), Uranus and Neptune (ice giants). Plus 5 recognised dwarf planets: Ceres, Pluto, Haumea, Makemake and Eris. Mnemonic: "My Very Educated Mother Just Served Us Nachos".' };
  if (/biggest|largest planet/.test(q)) return { title: 'Largest planet', text: 'Jupiter is the largest planet – 11 times Earth\u2019s diameter and 318 times its mass; more than twice the mass of all other planets combined.', bodyId: 'jupiter' };
  if (/smallest planet/.test(q)) return { title: 'Smallest planet', text: 'Mercury is the smallest planet (radius 2,440 km) – only slightly bigger than Earth\u2019s Moon. (Pluto is smaller but is a dwarf planet.)', bodyId: 'mercury' };
  if (/hottest/.test(q)) return { title: 'Hottest planet', text: 'Venus (464 °C) is the hottest planet thanks to its runaway greenhouse effect – hotter than Mercury even though Mercury is closer to the Sun.', bodyId: 'venus' };
  if (/coldest/.test(q)) return { title: 'Coldest planet', text: 'Uranus has the coldest atmosphere measured (−224 °C), although Neptune is farther out. Pluto, a dwarf planet, averages −229 °C.', bodyId: 'uranus' };
  if (/fastest|windiest/.test(q)) return { title: 'Record holders', text: 'Fastest orbit: Mercury (47.9 km/s). Fastest spin: Jupiter (9.9 h day). Fastest winds: Neptune (2,100 km/h). Most volcanic: Io. Tallest volcano: Olympus Mons on Mars (21.9 km).' };
  return { title: 'Hmm, I am not sure about that one', text: 'I can answer questions about any planet, dwarf planet or moon (size, distance, gravity, day, year, temperature, atmosphere, moons, interior, missions), and about concepts such as moon phases, eclipses, solar wind, auroras, seasons, orbits, the asteroid and Kuiper belts. Try selecting a body first and asking "How far is it from the Sun?"' };
}

export const SUGGESTIONS = ['Why does the Moon have phases?', 'How many moons does Jupiter have?', 'How far is Mars from the Sun?', 'What causes a solar eclipse?', 'Why is Pluto not a planet?', 'What is the solar wind?', 'How hot is Venus?', 'What is inside Saturn?', 'Why do we have seasons?', 'How strong is gravity on the Moon?'];
