/**
 * Local constructor logos used on team cards.
 *
 * Files were downloaded from Wikipedia / Wikimedia Commons and converted to
 * transparent PNGs. A logo is a trademark of its team and is used here only
 * to identify the constructor in this unofficial fan project.
 * Teams without a usable logo file get a typographic wordmark rendered in
 * the card component, so the visual language stays consistent.
 */
export interface TeamLogo {
  src?: string;
  alt: string;
  sourceUrl?: string;
  tone: 'light' | 'dark';
  generated?: boolean;
}

export const TEAM_LOGOS: Record<string, TeamLogo> = {
  'ferrari': {
    src: './cards/teams/ferrari.png',
    alt: "Logo Ferrari",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Scuderia_Ferrari_1950-1964_Logo.svg',
    tone: 'light',
  },
  'maserati': {
    src: './cards/teams/maserati.png',
    alt: "Logo Maserati",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Maserati_logo_2.svg',
    tone: 'light',
  },
  'alfa-romeo': {
    src: './cards/teams/alfa-romeo.png',
    alt: "Logo Alfa Romeo",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Alfa_Romeo_F1_Team_Stake_Logo.svg',
    tone: 'light',
  },
  'cooper': {
    src: './cards/teams/cooper.png',
    alt: "Logo Cooper",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Cooper.gif',
    tone: 'light',
  },
  'gordini': {
    src: './cards/teams/gordini.png',
    alt: "Logo Gordini",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Logo_of_Gordini.svg',
    tone: 'light',
  },
  'brm': {
    src: './cards/teams/brm.png',
    alt: "Logo BRM",
    sourceUrl: 'https://en.wikipedia.org/wiki/File:BritishRacingMotorsLogo.png',
    tone: 'light',
  },
  'vanwall': {
    src: './cards/teams/vanwall.png',
    alt: "Logo Vanwall",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Vanwall_logo.jpg',
    tone: 'light',
  },
  'mercedes': {
    src: './cards/teams/mercedes.png',
    alt: "Logo Mercedes",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_Petronas_F1_Team_logo_(2026).svg',
    tone: 'light',
  },
  'porsche': {
    src: './cards/teams/porsche.png',
    alt: "Logo Porsche",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Porsche_wordmark.svg',
    tone: 'light',
  },
  'lotus': {
    src: './cards/teams/lotus.png',
    alt: "Logo Team Lotus",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Lotus_Racing_logo.svg',
    tone: 'light',
  },
  'aston-martin': {
    src: './cards/teams/aston-martin.png',
    alt: "Logo Aston Martin",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Logo_Aston_Martin_Aramco_F1_Team_(2025).svg',
    tone: 'light',
  },
  'brabham': {
    src: './cards/teams/brabham.png',
    alt: "Logo Brabham",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Brabham_Racing_Organisation_logo.svg',
    tone: 'light',
  },
  'honda': {
    src: './cards/teams/honda.png',
    alt: "Logo Honda",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Logo_Honda_F1_Racing.svg',
    tone: 'light',
  },
  'eagle': {
    src: './cards/teams/eagle.png',
    alt: "Logo Eagle",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:EagleAAR.gif',
    tone: 'light',
  },
  'mclaren': {
    src: './cards/teams/mclaren.png',
    alt: "Logo McLaren",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:McLaren_Racing_logo.png',
    tone: 'light',
  },
  'matra': {
    src: './cards/teams/matra.png',
    alt: "Logo Matra",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Matra_Sports_logo.png',
    tone: 'light',
  },
  'march': {
    src: './cards/teams/march.png',
    alt: "Logo March",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:March.jpg',
    tone: 'light',
  },
  'tyrrell': {
    src: './cards/teams/tyrrell.png',
    alt: "Logo Tyrrell",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tyrrell.svg',
    tone: 'light',
  },
  'surtees': {
    alt: "Logo Surtees",
    tone: 'dark',
    generated: true,
  },
  'williams': {
    src: './cards/teams/williams.png',
    alt: "Logo Williams",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Logo_Atlassian_Williams_F1_Team_(2026).svg',
    tone: 'light',
  },
  'shadow': {
    src: './cards/teams/shadow.png',
    alt: "Logo Shadow",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Shadow_Racing_Cars_logo.jpg',
    tone: 'dark',
  },
  'ensign': {
    src: './cards/teams/ensign.png',
    alt: "Logo Ensign",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Ensign.gif',
    tone: 'light',
  },
  'penske': {
    src: './cards/teams/penske.png',
    alt: "Logo Penske",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Team_Penske_logo.svg',
    tone: 'light',
  },
  'hesketh': {
    src: './cards/teams/hesketh.png',
    alt: "Logo Hesketh",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Hesketh_Racing.gif',
    tone: 'light',
  },
  'fittipaldi': {
    src: './cards/teams/fittipaldi.png',
    alt: "Logo Fittipaldi",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Copersucar.gif',
    tone: 'light',
  },
  'ligier': {
    alt: "Logo Ligier",
    tone: 'dark',
    generated: true,
  },
  'wolf': {
    src: './cards/teams/wolf.png',
    alt: "Logo Wolf",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Logo_wolf_racing.png',
    tone: 'light',
  },
  'renault': {
    alt: "Logo Renault",
    tone: 'dark',
    generated: true,
  },
  'arrows': {
    src: './cards/teams/arrows.png',
    alt: "Logo Arrows",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Arrows2.gif',
    tone: 'light',
  },
  'toleman': {
    alt: "Logo Toleman",
    tone: 'dark',
    generated: true,
  },
  'minardi': {
    alt: "Logo Minardi",
    tone: 'dark',
    generated: true,
  },
  'benetton': {
    src: './cards/teams/benetton.png',
    alt: "Logo Benetton",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Benetton_F1_Logo.svg',
    tone: 'light',
  },
  'larrousse': {
    alt: "Logo Larrousse",
    tone: 'dark',
    generated: true,
  },
  'jordan': {
    alt: "Logo Jordan",
    tone: 'dark',
    generated: true,
  },
  'sauber': {
    alt: "Logo Sauber",
    tone: 'dark',
    generated: true,
  },
  'stewart': {
    alt: "Logo Stewart",
    tone: 'dark',
    generated: true,
  },
  'bar': {
    src: './cards/teams/bar.png',
    alt: "Logo BAR",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:British_american_racing_logo.png',
    tone: 'light',
  },
  'jaguar': {
    alt: "Logo Jaguar Racing",
    tone: 'dark',
    generated: true,
  },
  'toyota': {
    alt: "Logo Toyota",
    tone: 'dark',
    generated: true,
  },
  'super-aguri': {
    src: './cards/teams/super-aguri.png',
    alt: "Logo Super Aguri",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Super_Aguri_logo.svg',
    tone: 'light',
  },
  'toro-rosso': {
    src: './cards/teams/toro-rosso.png',
    alt: "Logo Toro Rosso",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Scuderia_Toro_Rosso_2018-2019_Logo.svg',
    tone: 'light',
  },
  'bmw-sauber': {
    src: './cards/teams/bmw-sauber.png',
    alt: "Logo BMW Sauber",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:BMW_Sauber_F1_Team_logo.svg',
    tone: 'light',
  },
  'force-india': {
    src: './cards/teams/force-india.png',
    alt: "Logo Force India",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Force_India.svg',
    tone: 'light',
  },
  'brawn-gp': {
    src: './cards/teams/brawn-gp.png',
    alt: "Logo Brawn GP",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Brawngplogo.png',
    tone: 'light',
  },
  'caterham': {
    src: './cards/teams/caterham.png',
    alt: "Logo Caterham",
    sourceUrl: 'https://fr.wikipedia.org/wiki/Fichier:Caterham_F1_Team_logo_2014.png',
    tone: 'light',
  },
  'marussia': {
    alt: "Logo Marussia",
    tone: 'dark',
    generated: true,
  },
  'lotus-f1': {
    alt: "Logo Lotus F1 Team",
    tone: 'dark',
    generated: true,
  },
  'haas': {
    src: './cards/teams/haas.png',
    alt: "Logo Haas",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:TGR_Haas_F1_Team_Logo_(2026).svg',
    tone: 'light',
  },
  'racing-point': {
    src: './cards/teams/racing-point.png',
    alt: "Logo Racing Point",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:BWT_Racing_Point_Logo.svg',
    tone: 'light',
  },
  'alphatauri': {
    alt: "Logo AlphaTauri",
    tone: 'dark',
    generated: true,
  },
  'alpine': {
    alt: "Logo Alpine",
    tone: 'dark',
    generated: true,
  },
  'red-bull-racing': {
    alt: "Logo Red Bull Racing",
    tone: 'dark',
    generated: true,
  },
  'rb': {
    alt: "Logo RB",
    tone: 'dark',
    generated: true,
  },
  'connaught': {
    alt: "Logo Connaught",
    tone: 'dark',
    generated: true,
  },
  'ram': {
    alt: "Logo RAM",
    tone: 'dark',
    generated: true,
  },
  'ags': {
    alt: "Logo AGS",
    tone: 'dark',
    generated: true,
  },
  'virgin': {
    alt: "Logo Virgin Racing",
    tone: 'dark',
    generated: true,
  },
  'hrt': {
    alt: "Logo HRT",
    tone: 'dark',
    generated: true,
  },
  'manor': {
    src: './cards/teams/manor.png',
    alt: "Logo Manor",
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Manor_F1_Team_logo.png',
    tone: 'light',
  },
  'midland': {
    alt: "Logo Midland",
    tone: 'dark',
    generated: true,
  },
  'spyker': {
    alt: "Logo Spyker",
    tone: 'dark',
    generated: true,
  },
  'prost': {
    alt: "Logo Prost",
    tone: 'dark',
    generated: true,
  },
};
