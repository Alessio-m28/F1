import { circuits } from './circuits';
import { drivers } from './drivers';
import { liveries } from './liveries';
import { memes } from './memes';
import { principals, type Principal } from './principals';
import { teams } from './teams';
import type {
  CardDef,
  CategoryKey,
  Driver,
  EditionKey,
  Livery,
  Meme,
  MemeMotif,
  RarityKey,
  Team,
} from './types';
import { EDITIONS, RARITIES, byRarityDesc, stepDown, stepUp } from './rarities';

/**
 * Card catalog.
 *
 * Cards are *generated* from the verified historical datasets so a single
 * driver/team/circuit record can back several collectible variants without
 * duplicating (or fabricating) historical facts. Every variant reuses only
 * recorded career totals — no invented per-season statistics.
 */

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const slug = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'x';

const TEAM_COLORS = new Map<string, [string, string]>();
const TEAM_BY_NAME = new Map<string, Team>();
for (const t of teams) {
  TEAM_COLORS.set(t.name, t.colors);
  TEAM_BY_NAME.set(t.name, t);
}

const FALLBACK_COLORS: [string, string] = ['#c8ced8', '#e10600'];

const MOTIF_PALETTE: Record<MemeMotif, [string, string, string]> = {
  radio: ['#4ce0d2', '#0d3b3a', '#072726'],
  strategy: ['#ff6b4a', '#3a1510', '#1a0a08'],
  tyre: ['#f2c14e', '#2b2b2b', '#0d0d0d'],
  pitstop: ['#6be675', '#10331a', '#071a0d'],
  podium: ['#ffd166', '#3a2a08', '#1a1204'],
  trophy: ['#e8b84b', '#2a1f06', '#12100a'],
  safetycar: ['#ffb703', '#2a2408', '#12110a'],
  drs: ['#4dabf7', '#0b2338', '#06131f'],
  shoey: ['#d0a166', '#2f1d10', '#150d07'],
  engine: ['#ff5c5c', '#2c0d0d', '#140606'],
  helmet: ['#b8c0ff', '#1b1740', '#0b0a1c'],
  crash: ['#ff8a5b', '#2d1208', '#140804'],
  rain: ['#7dd3fc', '#0b2233', '#06141d'],
  grid: ['#c3c9d6', '#1a1d24', '#0b0d11'],
  flag: ['#f87171', '#2a0d10', '#140608'],
  money: ['#86efac', '#0d2a19', '#06150d'],
  binoculars: ['#fcd34d', '#2b2410', '#141008'],
  calendar: ['#a78bfa', '#1e153a', '#0f0a1d'],
};

const CATEGORY_LABEL: Record<CategoryKey, string> = {
  driver: 'Pilote',
  team: 'Écurie',
  circuit: 'Circuit',
  livery: 'Livrée',
  meme: 'Meme',
  principal: 'Directeur',
};

/** Single ordered list for every category filter and progression row. */
export const CATEGORY_ORDER: CategoryKey[] = ['driver', 'team', 'circuit', 'livery', 'principal', 'meme'];

export const CATEGORY_LABEL_PLURAL: Record<CategoryKey, string> = {
  driver: 'Pilotes',
  team: 'Écuries',
  circuit: 'Circuits',
  livery: 'Livrées',
  principal: 'Directeurs',
  meme: 'Memes',
};

const fmt = new Intl.NumberFormat('fr-FR');

function value(floor: number, prestige: number, edition: EditionKey, variance = 1): number {
  const raw = floor * clamp(0.9 + prestige / 1250, 0.9, 3.2) * EDITIONS[edition].valueMultiplier * variance;
  return Math.round(raw / 5) * 5;
}

/* ------------------------------------------------------------------ drivers */

function driverPrestige(d: Driver): number {
  return d.championships * 150 + d.wins * 5 + d.podiums * 1.3 + d.poles * 2.1;
}

function driverRarity(d: Driver): RarityKey {
  const prestige = driverPrestige(d);
  if (d.championships >= 4 || prestige >= 1600) return 'iconic';
  if (d.championships >= 2 || prestige >= 560) return 'mythic';
  if (d.championships >= 1 || d.wins >= 13 || prestige >= 330) return 'legendary';
  if (d.wins >= 3 || d.podiums >= 15 || d.poles >= 8) return 'epic';
  if (d.wins >= 1 || d.podiums >= 5) return 'rare';
  if (d.podiums >= 1) return 'uncommon';
  return 'common';
}

const driverTags = (d: Driver) => [
  'driver',
  d.name,
  d.nationality,
  d.countryCode,
  ...d.teams,
  ...(d.championships > 0 ? ['champion', 'world-champion'] : []),
  ...(d.wins > 0 ? ['race-winner'] : []),
  ...(d.died ? ['in-memoriam'] : []),
];

function driverCard(
  d: Driver,
  suffix: string,
  rarity: RarityKey,
  edition: EditionKey,
  subtitle: string,
  flavor?: string,
): CardDef {
  const colors = TEAM_COLORS.get(d.teams[0]) ?? FALLBACK_COLORS;
  const meta: Record<string, string> = {
    Victoires: fmt.format(d.wins),
    Podiums: fmt.format(d.podiums),
    Poles: fmt.format(d.poles),
    Titres: fmt.format(d.championships),
    'Années': `${d.firstYear}–${d.lastYear}`,
  };
  return {
    id: `driver-${d.id}-${suffix}`,
    category: 'driver',
    name: d.name,
    subtitle,
    rarity,
    edition,
    refId: d.id,
    theme: { primary: colors[0], secondary: colors[1], accent: RARITIES[rarity].color },
    meta,
    baseValue: value(RARITIES[rarity].floor, driverPrestige(d), edition),
    flavor: flavor ?? d.bio,
    art: { kind: 'driver', number: d.number, helmet: [colors[0], colors[1]] },
    tags: driverTags(d),
  };
}

/** World Champions by season — real championship roll of honour. */
const CHAMPIONSHIP_YEARS: Array<{ year: number; driverId: string; team: string }> = [
  { year: 1950, driverId: 'giuseppe-farina', team: 'Alfa Romeo' },
  { year: 1951, driverId: 'juan-manuel-fangio', team: 'Alfa Romeo' },
  { year: 1952, driverId: 'alberto-ascari', team: 'Ferrari' },
  { year: 1953, driverId: 'alberto-ascari', team: 'Ferrari' },
  { year: 1954, driverId: 'juan-manuel-fangio', team: 'Mercedes' },
  { year: 1955, driverId: 'juan-manuel-fangio', team: 'Mercedes' },
  { year: 1956, driverId: 'juan-manuel-fangio', team: 'Ferrari' },
  { year: 1957, driverId: 'juan-manuel-fangio', team: 'Maserati' },
  { year: 1958, driverId: 'mike-hawthorn', team: 'Ferrari' },
  { year: 1959, driverId: 'jack-brabham', team: 'Cooper' },
  { year: 1960, driverId: 'jack-brabham', team: 'Cooper' },
  { year: 1961, driverId: 'phil-hill', team: 'Ferrari' },
  { year: 1962, driverId: 'graham-hill', team: 'BRM' },
  { year: 1963, driverId: 'jim-clark', team: 'Lotus' },
  { year: 1964, driverId: 'john-surtees', team: 'Ferrari' },
  { year: 1965, driverId: 'jim-clark', team: 'Lotus' },
  { year: 1966, driverId: 'jack-brabham', team: 'Brabham' },
  { year: 1967, driverId: 'denny-hulme', team: 'Brabham' },
  { year: 1968, driverId: 'graham-hill', team: 'Lotus' },
  { year: 1969, driverId: 'jackie-stewart', team: 'Matra' },
  { year: 1970, driverId: 'jochen-rindt', team: 'Lotus' },
  { year: 1971, driverId: 'jackie-stewart', team: 'Tyrrell' },
  { year: 1972, driverId: 'emerson-fittipaldi', team: 'Lotus' },
  { year: 1973, driverId: 'jackie-stewart', team: 'Tyrrell' },
  { year: 1974, driverId: 'emerson-fittipaldi', team: 'McLaren' },
  { year: 1975, driverId: 'niki-lauda', team: 'Ferrari' },
  { year: 1976, driverId: 'james-hunt', team: 'McLaren' },
  { year: 1977, driverId: 'niki-lauda', team: 'Ferrari' },
  { year: 1978, driverId: 'mario-andretti', team: 'Lotus' },
  { year: 1979, driverId: 'jody-scheckter', team: 'Ferrari' },
  { year: 1980, driverId: 'alan-jones', team: 'Williams' },
  { year: 1981, driverId: 'nelson-piquet', team: 'Brabham' },
  { year: 1982, driverId: 'keke-rosberg', team: 'Williams' },
  { year: 1983, driverId: 'nelson-piquet', team: 'Brabham' },
  { year: 1984, driverId: 'niki-lauda', team: 'McLaren' },
  { year: 1985, driverId: 'alain-prost', team: 'McLaren' },
  { year: 1986, driverId: 'alain-prost', team: 'McLaren' },
  { year: 1987, driverId: 'ayrton-senna', team: 'Lotus' },
  { year: 1988, driverId: 'ayrton-senna', team: 'McLaren' },
  { year: 1989, driverId: 'alain-prost', team: 'McLaren' },
  { year: 1990, driverId: 'ayrton-senna', team: 'McLaren' },
  { year: 1991, driverId: 'ayrton-senna', team: 'McLaren' },
  { year: 1992, driverId: 'nigel-mansell', team: 'Williams' },
  { year: 1993, driverId: 'alain-prost', team: 'Williams' },
  { year: 1994, driverId: 'michael-schumacher', team: 'Benetton' },
  { year: 1995, driverId: 'michael-schumacher', team: 'Benetton' },
  { year: 1996, driverId: 'damon-hill', team: 'Williams' },
  { year: 1997, driverId: 'jacques-villeneuve', team: 'Williams' },
  { year: 1998, driverId: 'mika-hakkinen', team: 'McLaren' },
  { year: 1999, driverId: 'mika-hakkinen', team: 'McLaren' },
  { year: 2000, driverId: 'michael-schumacher', team: 'Ferrari' },
  { year: 2001, driverId: 'michael-schumacher', team: 'Ferrari' },
  { year: 2002, driverId: 'michael-schumacher', team: 'Ferrari' },
  { year: 2003, driverId: 'michael-schumacher', team: 'Ferrari' },
  { year: 2004, driverId: 'michael-schumacher', team: 'Ferrari' },
  { year: 2005, driverId: 'fernando-alonso', team: 'Renault' },
  { year: 2006, driverId: 'fernando-alonso', team: 'Renault' },
  { year: 2007, driverId: 'kimi-raikkonen', team: 'Ferrari' },
  { year: 2008, driverId: 'lewis-hamilton', team: 'McLaren' },
  { year: 2009, driverId: 'jenson-button', team: 'Brawn GP' },
  { year: 2010, driverId: 'sebastian-vettel', team: 'Red Bull Racing' },
  { year: 2011, driverId: 'sebastian-vettel', team: 'Red Bull Racing' },
  { year: 2012, driverId: 'sebastian-vettel', team: 'Red Bull Racing' },
  { year: 2013, driverId: 'sebastian-vettel', team: 'Red Bull Racing' },
  { year: 2014, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2015, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2016, driverId: 'nico-rosberg', team: 'Mercedes' },
  { year: 2017, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2018, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2019, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2020, driverId: 'lewis-hamilton', team: 'Mercedes' },
  { year: 2021, driverId: 'max-verstappen', team: 'Red Bull Racing' },
  { year: 2022, driverId: 'max-verstappen', team: 'Red Bull Racing' },
  { year: 2023, driverId: 'max-verstappen', team: 'Red Bull Racing' },
  { year: 2024, driverId: 'max-verstappen', team: 'Red Bull Racing' },
  { year: 2025, driverId: 'lando-norris', team: 'McLaren' },
];

function buildDriverCards(): CardDef[] {
  const cards: CardDef[] = [];
  const byId = new Map(drivers.map((d) => [d.id, d]));

  for (const d of drivers) {
    const base = driverRarity(d);
    cards.push(
      driverCard(d, 'career', base, 'standard', `${d.teams[0] ?? 'Indépendant'} · ${d.firstYear}–${d.lastYear}`),
    );
    cards.push(
      driverCard(
        d,
        'first',
        stepDown(base, base === 'common' ? 0 : 2),
        'first-edition',
        `Débuts en ${d.firstYear} · ${d.nationality}`,
        `Première carte du pilote, saison rookie ${d.firstYear}.`,
      ),
    );
    if (d.podiums >= 1) {
      const r = d.wins >= 20 ? stepUp(base, 1) : base;
      cards.push(
        driverCard(
          d,
          'race-winner',
          r,
          'race-winner',
          d.wins > 0 ? `${fmt.format(d.wins)} victoires en carrière` : `${fmt.format(d.podiums)} podiums`,
          d.wins > 0 ? 'Édition Vainqueur de Course, réservée aux vainqueurs de Grand Prix.' : undefined,
        ),
      );
    }
    if (d.championships > 0) {
      cards.push(
        driverCard(
          d,
          'champion',
          base,
          'world-champion',
          `${d.championships}× Champion du Monde`,
          'Édition Champion du Monde : le sommet de la carrière.',
        ),
      );
    }
    if (d.championships >= 3 || d.wins >= 30) {
      cards.push(
        driverCard(
          d,
          'hof',
          stepUp(base, 1),
          'hall-of-fame',
          'Panthéon de la F1 · Légendes éternelles',
          'Tirage Panthéon, attribué aux carrières qui ont défini le sport.',
        ),
      );
    }
  }

  // One card per real driver/team pairing. Only the career totals are shown;
  // the dataset has no per-team statistics, so none are invented.
  for (const d of drivers) {
    const base = driverRarity(d);
    const rarity = base === 'common' ? 'common' : stepDown(base, 2);
    const seenTeams = new Set<string>();
    for (const teamName of d.teams) {
      if (seenTeams.has(teamName)) continue;
      seenTeams.add(teamName);
      const team = TEAM_BY_NAME.get(teamName);
      const colors = team?.colors ?? TEAM_COLORS.get(d.teams[0]) ?? FALLBACK_COLORS;
      const card = driverCard(
        d,
        `team-${slug(teamName)}`,
        rarity,
        'standard',
        'Pilote × Écurie',
        `${d.name} · ${teamName} : une association de sa carrière en Formule 1.`,
      );
      cards.push({
        ...card,
        name: `${d.name} · ${teamName}`,
        theme: { primary: colors[0], secondary: colors[1], accent: RARITIES[rarity].color },
        meta: { ...card.meta, Écurie: teamName, Lien: 'Pilote × Écurie' },
        art: { kind: 'driver', number: d.number, helmet: colors },
        tags: [...driverTags(d), teamName, 'driver-team'],
      });
    }
  }

  for (const entry of CHAMPIONSHIP_YEARS) {
    const d = byId.get(entry.driverId);
    if (!d) continue;
    const base = driverRarity(d);
    cards.push({
      ...driverCard(
        d,
        `${entry.year}`,
        base,
        'world-champion',
        `Champion du Monde ${entry.year} · ${entry.team}`,
        `Saison ${entry.year} : titre mondial conquis avec ${entry.team}.`,
      ),
      year: entry.year,
      tags: [...driverTags(d), String(entry.year), entry.team, 'season'],
    });
  }

  return cards;
}

/* -------------------------------------------------------------------- teams */

function teamPrestige(t: Team): number {
  return t.championships * 170 + t.wins * 4 + t.podiums * 1.1 + t.poles * 1.8;
}

function teamRarity(t: Team): RarityKey {
  const p = teamPrestige(t);
  if (t.championships >= 9) return 'iconic';
  if (t.championships >= 5) return 'mythic';
  if (t.championships >= 2) return 'legendary';
  if (t.championships >= 1 || p >= 700) return 'epic';
  if (t.wins >= 10) return 'rare';
  if (t.wins >= 1) return 'uncommon';
  return 'common';
}

const teamTags = (t: Team) => [
  'team',
  t.name,
  t.nationality,
  t.countryCode,
  ...(t.championships > 0 ? ['champion'] : []),
  'constructor',
];

function teamCard(t: Team, suffix: string, rarity: RarityKey, edition: EditionKey, subtitle: string, flavor?: string): CardDef {
  return {
    id: `team-${t.id}-${suffix}`,
    category: 'team',
    name: t.name,
    subtitle,
    rarity,
    edition,
    refId: t.id,
    theme: { primary: t.colors[0], secondary: t.colors[1], accent: RARITIES[rarity].color },
    meta: {
      'Titres': fmt.format(t.championships),
      Victoires: fmt.format(t.wins),
      Podiums: fmt.format(t.podiums),
      Saisons: `${t.firstYear}–${t.lastYear ?? 'auj.'}`,
      Base: t.base ?? '—',
    },
    baseValue: value(RARITIES[rarity].floor, teamPrestige(t), edition),
    flavor: flavor ?? t.bio,
    art: { kind: 'team', colors: t.colors },
    tags: teamTags(t),
  };
}

function buildTeamCards(): CardDef[] {
  const cards: CardDef[] = [];
  for (const t of teams) {
    const base = teamRarity(t);
    cards.push(teamCard(t, 'identity', base, 'standard', `${t.nationality} · ${t.firstYear}–${t.lastYear ?? 'présent'}`));
    if (t.championships >= 1 || t.wins >= 8) {
      cards.push(
        teamCard(
          t,
          'heritage',
          stepUp(base, 1),
          t.championships >= 5 ? 'hall-of-fame' : 'anniversary',
          `${t.championships} titre${t.championships > 1 ? 's' : ''} constructeur${t.championships > 1 ? 's' : ''} · Héritage`,
          'Édition Héritage : l\'histoire d\'une écurie qui a marqué le championnat.',
        ),
      );
    }
    if (t.championships >= 5) {
      cards.push(
        teamCard(t, 'limited', stepUp(base, 1), 'limited', 'Édition limitée · Livrée d\'usine', 'Tirage limité réservé au booster limité.'),
      );
    }
  }
  return cards;
}

/* ----------------------------------------------------------------- circuits */

function circuitPrestige(c: (typeof circuits)[number]): number {
  const years = (c.lastYear ?? 2025) - c.firstYear;
  return years * 3.2 + c.turns * 0.7 + (c.lastYear === null ? 120 : 0) + (c.firstYear < 1960 ? 130 : 0);
}

function circuitRarity(c: (typeof circuits)[number]): RarityKey {
  const p = circuitPrestige(c);
  if (c.firstYear <= 1950 && (c.lastYear === null || c.lastYear >= 2020)) return 'iconic';
  if (p >= 320) return 'mythic';
  if (p >= 220) return 'legendary';
  if (p >= 150) return 'epic';
  if (p >= 95) return 'rare';
  if (p >= 55) return 'uncommon';
  return 'common';
}

const circuitTags = (c: (typeof circuits)[number]) => [
  'circuit',
  c.name,
  c.city,
  c.country,
  c.countryCode,
  String(c.firstYear),
  ...(c.lastYear === null ? ['active'] : ['historic']),
];

function circuitCard(
  c: (typeof circuits)[number],
  suffix: string,
  rarity: RarityKey,
  edition: EditionKey,
  subtitle: string,
  flavor?: string,
): CardDef {
  const hue = hash(c.id) % 360;
  return {
    id: `circuit-${c.id}-${suffix}`,
    category: 'circuit',
    name: c.name,
    subtitle,
    rarity,
    edition,
    refId: c.id,
    firstYear: c.firstYear,
    theme: {
      primary: `hsl(${hue} 65% 58%)`,
      secondary: `hsl(${(hue + 40) % 360} 60% 42%)`,
      accent: RARITIES[rarity].color,
    } as CardDef['theme'],
    meta: {
      Longueur: `${c.lengthKm.toLocaleString('fr-FR')} km`,
      Virages: fmt.format(c.turns),
      Années: `${c.firstYear}–${c.lastYear ?? 'auj.'}`,
      'Record du tour': c.lapRecord ? `${c.lapRecord.time}` : '—',
    },
    baseValue: value(RARITIES[rarity].floor, circuitPrestige(c), edition),
    flavor: flavor ?? c.bio,
    art: { kind: 'circuit', layout: c.layout },
    tags: circuitTags(c),
  };
}

function buildCircuitCards(): CardDef[] {
  const cards: CardDef[] = [];
  for (const c of circuits) {
    const base = circuitRarity(c);
    cards.push(
      circuitCard(c, 'track', base, 'standard', `${c.city}, ${c.country} · ${c.lastYear === null ? 'au calendrier' : `jusqu'en ${c.lastYear}`}`),
    );
    if (c.lastYear === null || c.firstYear < 1970) {
      cards.push(
        circuitCard(
          c,
          'heritage',
          stepUp(base, 1),
          c.lastYear === null ? 'anniversary' : 'historical-moment',
          c.lastYear === null ? 'Temple moderne de la Formule 1' : 'Circuit disparu du calendrier',
          c.trivia[0],
        ),
      );
    }

    // One card per named corner, linked to its circuit and layout.
    const cornerRarity = base === 'common' ? 'common' : stepDown(base, 2);
    (c.corners ?? []).forEach((corner, index) => {
      const clean = corner.trim();
      if (!clean) return;
      const card = circuitCard(
        c,
        `corner-${index + 1}-${slug(clean)}`,
        cornerRarity,
        'standard',
        c.name,
        `Virage ${clean} · ${c.name}.`,
      );
      cards.push({
        ...card,
        name: `${clean} · ${c.city}`,
        meta: { ...card.meta, Circuit: c.name, Virage: clean, 'N°': String(index + 1) },
        tags: [...circuitTags(c), clean, 'corner'],
      });
    });
  }
  return cards;
}

/* ------------------------------------------------------------------ liveries */

function liveryPrestige(l: Livery): number {
  const t = TEAM_BY_NAME.get(l.team);
  return (l.wins ?? 0) * 9 + (l.championships ?? 0) * 120 + (t ? t.championships * 12 : 0) + (l.year < 1980 ? 90 : 0);
}

function liveryRarity(l: Livery): RarityKey {
  const p = liveryPrestige(l);
  if ((l.championships ?? 0) >= 1 || p >= 700) return 'iconic';
  if (p >= 380) return 'mythic';
  if (p >= 210) return 'legendary';
  if (p >= 100) return 'epic';
  if (p >= 45) return 'rare';
  if (p >= 12) return 'uncommon';
  return 'common';
}

const liveryTags = (l: Livery) => [
  'livery',
  l.team,
  l.car,
  String(l.year),
  ...l.sponsors,
  ...(l.championships ? ['champion', 'champion-car'] : []),
];

function liveryCard(l: Livery, suffix: string, rarity: RarityKey, edition: EditionKey, subtitle: string, flavor?: string): CardDef {
  return {
    id: `livery-${l.id}-${suffix}`,
    category: 'livery',
    name: l.car,
    subtitle,
    rarity,
    edition,
    refId: l.id,
    year: l.year,
    theme: { primary: l.colors[0], secondary: l.colors[1], accent: l.colors[2] },
    meta: {
      Écurie: l.team,
      Saison: String(l.year),
      Pilotes: l.drivers.slice(0, 2).join(' · '),
      Victoires: l.wins !== undefined ? fmt.format(l.wins) : '—',
      Sponsors: l.sponsors.slice(0, 3).join(' · ') || '—',
    },
    baseValue: value(RARITIES[rarity].floor, liveryPrestige(l), edition),
    flavor: flavor ?? l.bio,
    art: { kind: 'livery', colors: l.colors, car: l.car, sponsors: l.sponsors },
    tags: liveryTags(l),
  };
}

function buildLiveryCards(): CardDef[] {
  const cards: CardDef[] = [];
  for (const l of liveries) {
    const base = liveryRarity(l);
    cards.push(
      liveryCard(l, 'car', base, 'standard', `${l.team} · ${l.year} · ${l.drivers[0] ?? ''}`),
    );
    if (l.championships || (l.wins ?? 0) >= 8) {
      cards.push(
        liveryCard(
          l,
          'limited',
          stepUp(base, 1),
          'limited',
          `Édition limitée · ${l.team} ${l.year}`,
          'Tirage limité : châssis de légende, série numérotée.',
        ),
      );
    }
  }

  // One card per driver who raced the car, using the recorded crew list.
  for (const l of liveries) {
    const base = liveryRarity(l);
    const rarity = base === 'common' ? 'common' : stepDown(base, 1);
    const seenDrivers = new Set<string>();
    for (const driverName of l.drivers) {
      const clean = driverName.trim();
      if (!clean || seenDrivers.has(clean)) continue;
      seenDrivers.add(clean);
      const card = liveryCard(
        l,
        `driver-${slug(clean)}`,
        rarity,
        'standard',
        `${l.team} · ${l.year}`,
        `${clean} a piloté ${l.car} en ${l.year}.`,
      );
      cards.push({
        ...card,
        name: `${clean} · ${l.car}`,
        meta: { ...card.meta, Pilote: clean },
        tags: [...liveryTags(l), clean, 'driver-livery'],
      });
    }
  }
  return cards;
}

/* --------------------------------------------------------------------- memes */

function memePrestige(m: Meme): number {
  return RARITIES[m.rarity].order * 140 + hash(m.id) % 120;
}

function buildMemeCards(): CardDef[] {
  return memes.map((m) => {
    const palette = MOTIF_PALETTE[m.motif] ?? ['#c8ced8', '#12161d', '#06070a'];
    return {
      id: `meme-${m.id}`,
      category: 'meme' as const,
      name: m.title,
      subtitle: m.subject,
      rarity: m.rarity,
      edition: m.rarity === 'iconic' ? ('limited' as const) : ('standard' as const),
      refId: m.id,
      theme: { primary: palette[0], secondary: palette[1], accent: palette[2] },
      meta: {
        Sujet: m.subject,
        Série: 'Meme Collection',
        Référence: m.tags?.[0] ?? m.subject,
      },
      baseValue: value(RARITIES[m.rarity].floor, memePrestige(m), 'standard', 0.9),
      flavor: m.description,
      art: { kind: 'meme' as const, motif: m.motif },
      tags: ['meme', m.subject, m.motif, ...(m.tags ?? [])],
      motif: m.motif,
    };
  });
}

/* --------------------------------------------------------------- principals */

function principalPrestige(p: Principal): number {
  return p.titles * 170 + (p.wins ?? 0) * 4;
}

function principalRarity(p: Principal): RarityKey {
  if (p.titles >= 7) return 'iconic';
  if (p.titles >= 5) return 'mythic';
  if (p.titles >= 1) return 'legendary';
  return 'epic';
}

function principalCard(p: Principal): CardDef {
  const rarity = principalRarity(p);
  const teamLabel = p.teams.join(' / ');
  return {
    id: `principal-${p.id}-identity`,
    category: 'principal',
    name: p.name,
    subtitle: `${teamLabel} · ${p.from}–${p.to ?? 'auj.'}`,
    rarity,
    edition: 'hall-of-fame',
    refId: p.id,
    theme: { primary: p.colors[0], secondary: p.colors[1], accent: RARITIES[rarity].color },
    meta: {
      Titres: fmt.format(p.titles),
      Saisons: `${p.from}–${p.to ?? 'auj.'}`,
      Écurie: teamLabel,
      Nationalité: p.nationality,
    },
    baseValue: value(RARITIES[rarity].floor, principalPrestige(p), 'hall-of-fame'),
    flavor: p.bio,
    art: { kind: 'principal', colors: p.colors },
    tags: [
      'principal',
      'team-principal',
      p.name,
      ...p.teams,
      p.nationality,
      p.countryCode,
      ...(p.titles > 0 ? ['champion'] : []),
    ],
  };
}

function buildPrincipalCards(): CardDef[] {
  return principals.map(principalCard);
}

/* ------------------------------------------------------------------- catalog */

function buildCatalog(): CardDef[] {
  const seen = new Set<string>();
  const all = [
    ...buildDriverCards(),
    ...buildTeamCards(),
    ...buildCircuitCards(),
    ...buildLiveryCards(),
    ...buildMemeCards(),
    ...buildPrincipalCards(),
  ];
  const unique: CardDef[] = [];
  for (const card of all) {
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    unique.push(card);
  }
  unique.sort((a, b) => byRarityDesc(a, b) || a.name.localeCompare(b.name, 'fr'));
  return unique;
}

export const CATALOG: CardDef[] = buildCatalog();
export const CARD_BY_ID: Map<string, CardDef> = new Map(CATALOG.map((c) => [c.id, c]));

export const CATALOG_STATS = {
  total: CATALOG.length,
  byCategory: CATALOG.reduce<Record<string, number>>((acc, c) => {
    acc[c.category] = (acc[c.category] ?? 0) + 1;
    return acc;
  }, {}),
  byRarity: CATALOG.reduce<Record<string, number>>((acc, c) => {
    acc[c.rarity] = (acc[c.rarity] ?? 0) + 1;
    return acc;
  }, {}),
};

export function getCard(id: string): CardDef | undefined {
  return CARD_BY_ID.get(id);
}

export function categoryLabel(c: CategoryKey): string {
  return CATEGORY_LABEL[c];
}

export { CHAMPIONSHIP_YEARS };

/* -------------------------------------------------------------- pack filters */

export function cardEligibleForPack(
  card: CardDef,
  pack: { pool: CategoryKey[]; filter?: 'champions' | 'winners' | 'limited' | 'none' },
): boolean {
  if (!pack.pool.includes(card.category)) return false;
  if (pack.filter === 'champions') {
    return card.tags.includes('champion') || card.tags.includes('champion-car');
  }
  if (pack.filter === 'limited') return card.edition === 'limited';
  if (pack.filter === 'winners') return card.tags.includes('race-winner');
  return true;
}

export function cardSearchText(card: CardDef): string {
  return `${card.name} ${card.subtitle} ${card.tags.join(' ')} ${card.rarity} ${card.category}`.toLowerCase();
}

/** Distinct filter facets derived from the catalog. */
export const FACETS = {
  teams: Array.from(new Set(CATALOG.flatMap((c) => c.tags).filter((t) => TEAM_BY_NAME.has(t)))).sort((a, b) =>
    a.localeCompare(b, 'fr'),
  ),
  nations: Array.from(
    new Set(drivers.map((d) => d.nationality)),
  ).sort((a, b) => a.localeCompare(b, 'fr')),
  circuits: circuits.map((c) => ({ id: c.id, name: c.name, country: c.country })),
  editions: Object.values(EDITIONS).map((e) => ({ key: e.key, label: e.label })),
  sponsors: Array.from(new Set(liveries.flatMap((l) => l.sponsors))).sort((a, b) => a.localeCompare(b, 'fr')),
};
