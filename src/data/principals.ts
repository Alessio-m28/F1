/**
 * Team principals.
 *
 * Only recorded facts: the team(s) they led, the seasons, and the constructors'
 * championships won under their leadership. No invented per-season numbers.
 */
export interface Principal {
  id: string;
  name: string;
  nationality: string;
  countryCode: string;
  teams: string[];
  colors: [string, string];
  from: number;
  to: number | null;
  titles: number;
  wins?: number;
  bio: string;
}

export const principals: Principal[] = [
  {
    id: 'enzo-ferrari',
    name: 'Enzo Ferrari',
    nationality: 'Italie',
    countryCode: 'IT',
    teams: ['Ferrari'],
    colors: ['#e10600', '#1a1a1a'],
    from: 1950,
    to: 1988,
    titles: 8,
    bio: "Fondateur de la Scuderia Ferrari en 1929, il dirige l'écurie de Maranello jusqu'à sa mort en 1988. Sous sa direction, Ferrari remporte huit titres constructeurs.",
  },
  {
    id: 'colin-chapman',
    name: 'Colin Chapman',
    nationality: 'Royaume-Uni',
    countryCode: 'GB',
    teams: ['Team Lotus'],
    colors: ['#1f6f3f', '#f2c200'],
    from: 1954,
    to: 1982,
    titles: 7,
    bio: "Fondateur de Lotus, ingénieur et patron visionnaire. Il mène l'écurie à sept titres constructeurs et révolutionne la monoplace avant sa mort en 1982.",
  },
  {
    id: 'frank-williams',
    name: 'Frank Williams',
    nationality: 'Royaume-Uni',
    countryCode: 'GB',
    teams: ['Williams'],
    colors: ['#0a2a66', '#ffffff'],
    from: 1977,
    to: 2012,
    titles: 9,
    bio: "Il fonde Williams Grand Prix Engineering en 1977. Neuf titres constructeurs plus tard, son nom reste lié à l'une des plus grandes écuries britanniques.",
  },
  {
    id: 'ron-dennis',
    name: 'Ron Dennis',
    nationality: 'Royaume-Uni',
    countryCode: 'GB',
    teams: ['McLaren'],
    colors: ['#ff8000', '#1a1a1a'],
    from: 1981,
    to: 2009,
    titles: 7,
    bio: "Il prend les commandes de McLaren en 1981 et en fait une machine à gagner : sept titres constructeurs et un centre technologique devenu une référence.",
  },
  {
    id: 'jean-todt',
    name: 'Jean Todt',
    nationality: 'France',
    countryCode: 'FR',
    teams: ['Ferrari'],
    colors: ['#e10600', '#1a1a1a'],
    from: 1993,
    to: 2007,
    titles: 6,
    bio: "Il relance Ferrari à la fin des années 1990. De 1999 à 2004, l'écurie enchaîne six titres constructeurs. Il préside ensuite la FIA.",
  },
  {
    id: 'flavio-briatore',
    name: 'Flavio Briatore',
    nationality: 'Italie',
    countryCode: 'IT',
    teams: ['Benetton', 'Renault'],
    colors: ['#00a650', '#ffd400'],
    from: 1991,
    to: 2009,
    titles: 3,
    bio: "Patron de Benetton puis de Renault, il décroche trois titres constructeurs, avec Schumacher en 1995 et Alonso en 2005 et 2006.",
  },
  {
    id: 'ken-tyrrell',
    name: 'Ken Tyrrell',
    nationality: 'Royaume-Uni',
    countryCode: 'GB',
    teams: ['Tyrrell'],
    colors: ['#1d4ed8', '#f8fafc'],
    from: 1970,
    to: 1998,
    titles: 1,
    bio: "Fondateur de Tyrrell, il mène Jackie Stewart puis James Hunt au titre mondial. Sa P34 à six roues reste l'une des monoplaces les plus célèbres.",
  },
  {
    id: 'eddie-jordan',
    name: 'Eddie Jordan',
    nationality: 'Irlande',
    countryCode: 'IE',
    teams: ['Jordan'],
    colors: ['#ffd400', '#111111'],
    from: 1991,
    to: 2005,
    titles: 0,
    wins: 4,
    bio: "Fondateur de Jordan Grand Prix, il fait débuter Michael Schumacher en 1991. Son écurie jaune signe quatre victoires entre 1998 et 2003.",
  },
  {
    id: 'christian-horner',
    name: 'Christian Horner',
    nationality: 'Royaume-Uni',
    countryCode: 'GB',
    teams: ['Red Bull Racing'],
    colors: ['#1e3a8a', '#dc2626'],
    from: 2005,
    to: 2025,
    titles: 6,
    bio: "Il dirige Red Bull Racing de 2005 à 2025. Sous sa direction, l'écurie gagne six titres constructeurs et huit titres pilotes.",
  },
  {
    id: 'toto-wolff',
    name: 'Toto Wolff',
    nationality: 'Autriche',
    countryCode: 'AT',
    teams: ['Mercedes'],
    colors: ['#00a19b', '#111111'],
    from: 2013,
    to: null,
    titles: 8,
    bio: "Il rejoint Mercedes en 2013 et prend la direction de l'écurie. Huit titres constructeurs suivent, de 2014 à 2021.",
  },
];
