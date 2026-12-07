import type { CardDef } from './types';
import { hashString } from '../utils/format';
import { ENTITY_PHOTOS } from './entityPhotos';

/**
 * Photographies Wikimedia Commons vérifiées (auteur, licence, page source).
 *
 * The files live in `public/cards/` and are referenced relatively so the same
 * build works at the root or under a GitHub Pages project path.
 *
 * Cards whose entity has no verified photo fall back to one of these same
 * library photos, flagged `illustrative: true` so the UI never presents it as
 * a documentary image of that entity.
 */
export interface CardPhoto {
  src: string;
  alt: string;
  /** File title on Commons, used verbatim in the attribution line. */
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  /** CSS object-position, chosen so the subject survives the card crop. */
  position?: string;
  /** How the image fills the card frame. */
  fit?: 'cover' | 'contain';
  /** True when the photo illustrates the category, not the exact entity. */
  illustrative?: boolean;
}

const file = (name: string) => `./cards/${name}`;

const commons = (page: string) => `https://commons.wikimedia.org/wiki/File:${page}`;

export const PHOTOS: Record<string, CardPhoto> = {
  /* ------------------------------------------------------------- drivers */
  'lewis-hamilton': {
    src: file('hamilton.jpg'),
    alt: 'Lewis Hamilton au Grand Prix du Canada 2019',
    title: 'Lewis Hamilton, 2019 Canadian Grand Prix (cropped)',
    author: 'Steve Melnyk',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: commons('Lewis_Hamilton,_2019_Canadian_Grand_Prix_%28cropped%29.jpg'),
    position: 'center 25%',
  },
  'max-verstappen': {
    src: file('verstappen.jpg'),
    alt: 'Max Verstappen au Grand Prix de Chine 2024',
    title: 'Max Verstappen 2024 Chinese GP',
    author: 'Liauzh',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Max_Verstappen_2024_Chinese_GP.jpg'),
    position: 'center 30%',
  },
  'ayrton-senna': {
    src: file('senna.jpg'),
    alt: 'Ayrton Senna au Grand Prix des États-Unis 1991',
    title: 'Ayrton Senna 1991 USA',
    author: 'Stuart Seeger',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: commons('Ayrton_Senna_1991_USA.jpg'),
    position: 'center 40%',
  },
  'michael-schumacher': {
    src: file('schumacher.jpg'),
    alt: 'Michael Schumacher avec la Ferrari en 2004',
    title: 'Michael Schumacher Ferrari 2004',
    author: 'Rick Dikeman',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    sourceUrl: commons('Michael_Schumacher_Ferrari_2004.jpg'),
    position: 'center 30%',
  },
  'charles-leclerc': {
    src: file('leclerc.jpg'),
    alt: 'Charles Leclerc en 2024',
    title: 'Charles Leclerc (53837544592)',
    author: 'Peter Menzel',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    sourceUrl: commons('Charles_Leclerc_%2853837544592%29.jpg'),
    position: 'center 30%',
  },
  'fernando-alonso': {
    src: file('alonso.jpg'),
    alt: 'Fernando Alonso au Grand Prix de Chine 2024',
    title: 'Fernando Alonso 2024 Chinese GP',
    author: 'Liauzh',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Fernando_Alonso_2024_Chinese_GP.jpg'),
    position: 'center 30%',
  },
  'sebastian-vettel': {
    src: file('vettel.jpg'),
    alt: 'Sebastian Vettel au Grand Prix de Chine 2019',
    title: 'Sebastian Vettel, 2019 Chinese GP',
    author: 'Liauzh',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Sebastian_Vettel,_2019_Chinese_GP.jpg'),
    position: 'center 30%',
  },
  'alain-prost': {
    src: file('prost.jpg'),
    alt: 'Alain Prost au Grand Prix des États-Unis 1990 à Phoenix',
    title: 'Alain Prost, 1990 USA GP Phoenix',
    author: 'Stuart Seeger',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: commons('Alain_Prost,_1990_USA_GP_Phoenix.jpg'),
    position: 'center 30%',
  },
  'niki-lauda': {
    src: file('lauda.jpg'),
    alt: 'Niki Lauda au Grand Prix de Grande-Bretagne 1976',
    title: 'Niki Lauda 1976 British Grand Prix',
    author: 'Smudge 9000',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: commons('Niki_Lauda_1976_British_Grand_Prix.jpg'),
    position: 'center 30%',
  },

  /* ------------------------------------------------------------- liveries */
  'ferrari-sf24-2024': {
    src: file('ferrari-sf24.jpg'),
    alt: 'Ferrari SF-24 au Grand Prix du Japon 2024',
    title: 'SF-24 at the Japanese GP',
    author: 'Cineyas',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('SF-24_at_the_Japanese_GP.jpg'),
    position: 'center 62%',
  },
  'mclaren-mcl38-2024': {
    src: file('mclaren-mcl38.jpg'),
    alt: 'McLaren MCL38 de Lando Norris en 2024',
    title: '2024 McLaren MCL38 Lando Norris F1',
    author: 'Calreyn88',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('2024_McLaren_MCL38_Lando_Norris_F1.jpg'),
    position: 'center 62%',
  },
  'lotus-72-1970': {
    src: file('lotus-72.jpg'),
    alt: 'Lotus 72 exposée à Londres',
    title: 'Lotus 72 at Formula 1 Exhibition, London 02',
    author: 'Hullian111',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Lotus_72_at_Formula_1_Exhibition,_London_02.jpg'),
    position: 'center 62%',
  },
  'ferrari-312t-1975': {
    src: file('ferrari-312t.jpg'),
    alt: 'Ferrari 312T de Niki Lauda',
    title: 'Niki Lauda Ferrari 312T JPGP S 75 2',
    author: 'Gillfoto',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    sourceUrl: commons('Niki_Lauda_Ferrari_312T_JPGP_S_75_2.jpg'),
    position: 'center 62%',
  },

  /* ------------------------------------------------------------- circuits */
  monaco: {
    src: file('monaco.jpg'),
    alt: 'Vue aérienne du circuit de Monaco',
    title: 'Circuit de Monaco, April 1, 2018 SkySat',
    author: 'Planet Labs, Inc.',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Circuit_de_Monaco,_April_1,_2018_SkySat.jpg'),
    position: 'center',
  },
  silverstone: {
    src: file('silverstone.jpg'),
    alt: 'Vue aérienne du circuit de Silverstone',
    title: 'Silverstone Circuit with Brackley Hatch behind, aerial 2017, geograph 5436763 by Chris',
    author: 'Chris',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    sourceUrl: commons(
      'Silverstone_Circuit_with_Brackley_Hatch_behind,_aerial_2017,_geograph_5436763_by_Chris.jpg',
    ),
    position: 'center',
  },
  monza: {
    src: file('monza.jpg'),
    alt: 'Autodromo Nazionale di Monza',
    title: 'Autodromo Nazionale di Monza, Italy (Ank Kumar) 04',
    author: 'Ank Kumar',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Autodromo_Nazionale_di_Monza,_Italy_%28Ank_Kumar%29_04.jpg'),
    position: 'center',
  },
  'spa-francorchamps': {
    src: file('spa.jpg'),
    alt: 'Le virage de l’Eau Rouge à Spa-Francorchamps',
    title: 'Kurve Eau Rouge-Raidillon',
    author: 'Cutkiller2018',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Kurve_Eau_Rouge-Raidillon.jpg'),
    position: 'center 55%',
  },
  suzuka: {
    src: file('suzuka.jpg'),
    alt: 'Vue aérienne du circuit de Suzuka',
    title: 'Suzuka International Racing Course, July 10, 2018 SkySat',
    author: 'Planet Labs, Inc.',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Suzuka_International_Racing_Course,_July_10,_2018_SkySat.jpg'),
    position: 'center',
  },

  /* --------------------------------- teams illustrated by a 2024 car */
  'red-bull-racing': {
    src: file('red-bull-rb20.jpg'),
    alt: 'Red Bull RB20 en 2024',
    title: '2024 Red Bull RB20',
    author: 'Calreyn88',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('2024_Red_Bull_RB20.jpg'),
    position: 'center 62%',
  },
  mercedes: {
    src: file('mercedes-w15.jpg'),
    alt: 'Mercedes W15 exposée en 2024',
    title: 'Mercedes W15 on display - 2024 Chinese GP',
    author: 'Liauzh',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('Mercedes_W15_on_display_-_2024_Chinese_GP.jpg'),
    position: 'center 62%',
  },
  williams: {
    src: file('williams-fw46.jpg'),
    alt: 'Williams FW46 en 2024',
    title: '2024 Williams FW46',
    author: 'Calreyn88',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: commons('2024_Williams_FW46.jpg'),
    position: 'center 62%',
  },
};

/** Team photos illustrate the modern team on its identity card only. */
const TEAM_PHOTO_IDS = new Set(['red-bull-racing', 'mercedes', 'williams']);

/** Landscape car photos used when a card has no exact photo. */
const CAR_PHOTOS: CardPhoto[] = [
  PHOTOS['ferrari-sf24-2024'],
  PHOTOS['mclaren-mcl38-2024'],
  PHOTOS['lotus-72-1970'],
  PHOTOS['ferrari-312t-1975'],
  PHOTOS['red-bull-racing'],
  PHOTOS['mercedes'],
  PHOTOS['williams'],
];

/** Aerial/trackside photos used when a circuit has no exact photo. */
const CIRCUIT_PHOTOS: CardPhoto[] = [
  PHOTOS.monaco,
  PHOTOS.silverstone,
  PHOTOS.monza,
  PHOTOS['spa-francorchamps'],
  PHOTOS.suzuka,
];

/**
 * Return the best available image for a card.
 *
 * - exact entity photo when one is verified;
 * - otherwise a clearly flagged illustrative photo of the same category
 *   (cars for drivers/teams/liveries, tracks for circuits);
 * - memes keep their original hand-drawn art.
 */
export function photoForCard(card: CardDef): CardPhoto | undefined {
  if (card.category === 'meme') return undefined;

  const exact = PHOTOS[card.refId];
  if (exact) {
    if (TEAM_PHOTO_IDS.has(card.refId) && !card.id.endsWith('-identity')) {
      return ENTITY_PHOTOS.team?.[card.refId] ?? illustrativePhoto(card);
    }
    return exact;
  }
  const entity = ENTITY_PHOTOS[card.category]?.[card.refId];
  if (entity) return entity;
  return illustrativePhoto(card);
}

function illustrativePhoto(card: CardDef): CardPhoto {
  const pool = card.category === 'circuit' ? CIRCUIT_PHOTOS : CAR_PHOTOS;
  const index = hashString(card.refId) % pool.length;
  return { ...pool[index], illustrative: true, alt: `Visuel d’illustration — ${pool[index].alt}` };
}

export const PHOTO_LIST: CardPhoto[] = Object.values(PHOTOS);
export const ENTITY_PHOTO_LIST: CardPhoto[] = Object.values(ENTITY_PHOTOS).flatMap((group) => Object.values(group));

/** Every local image used by the game, deduplicated by file path. */
export const ALL_PHOTOS: CardPhoto[] = Array.from(
  new Map([...PHOTO_LIST, ...ENTITY_PHOTO_LIST].map((photo) => [photo.src, photo])).values(),
);
