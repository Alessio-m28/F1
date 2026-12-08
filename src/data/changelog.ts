export type ChangeKind = 'new' | 'improved' | 'fixed';

export interface ChangelogGroup {
  kind: ChangeKind;
  items: string[];
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  groups: ChangelogGroup[];
}

/** Version affichée dans le jeu. La première entrée du journal doit la reprendre. */
export const APP_VERSION = '1.6.0';

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.6.0',
    date: '2026-12-08',
    title: 'Le paddock en direct',
    summary: 'Un salon multijoueur pair-à-pair ouvre ses portes, avec du vrai monde, du chat en direct et des bots qui savent se faire oublier.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouvelle page Paddock accessible depuis le menu : salon en direct, présence, chat, profils et flux d’activité.',
          'Multijoueur pair-à-pair : le premier joueur héberge le salon et les autres le rejoignent sans compte ni serveur de jeu.',
          'Huit bots identifiés BOT, avec des personnalités, des horaires, des absences, des temps de frappe variables et des réponses parfois absentes.',
          'Les ouvertures de boosters, ventes, enchères et échanges conclus apparaissent dans le flux du paddock.',
          'Les profils partagent le nom, la vitrine, les statistiques de collection et la carte fétiche.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le salon reste connecté quand vous naviguez vers les boosters, le marché ou la collection.',
          'Bascule automatique en salon local avec bots si le réseau, le cloud de signalisation ou l’hôte est indisponible.',
          'Les sauvegardes, la collection et les transactions restent locales : le Paddock est un salon social, pas une banque de cartes.',
        ],
      },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-08',
    title: 'Ouverture en série',
    summary: 'Tout le stock de boosters peut partir d’un coup, avec une révélation carte par carte et des raccourcis vers les hautes raretés.',
    groups: [
      {
        kind: 'new',
        items: [
          'Bouton « Tout ouvrir » pour enchaîner jusqu’à 20 boosters disponibles en une seule cérémonie.',
          'Révélation combinée triée de la carte commune à la plus rare, toujours une par une.',
          'Raccourci Épique+ et saut direct à chaque palier de rareté présent dans le tirage.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Disponible pour le Classique gratuit comme pour l’ULTRA, dans la limite des crédits.',
          'Barre de progression compacte pour les gros tirages, à la place des points trop nombreux.',
        ],
      },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-08',
    title: 'Le grand catalogue',
    summary: 'Toutes les cartes du jeu réunies dans une nouvelle page, de la rareté la plus haute à la plus commune.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouvelle page Catalogue accessible depuis le menu.',
          '1 150 cartes triées par rareté descendante, de l’Iconique à la Commune.',
          'Filtres par rareté avec compteurs et affichage progressif.',
        ],
      },
      {
        kind: 'improved',
        items: ['Chaque carte reste cliquable pour ouvrir sa fiche et son historique de marché.'],
      },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-08',
    title: 'Chargement express',
    summary: 'Le jeu s’ouvre plus vite, les pages arrivent à la demande et la navigation ne bloque plus.',
    groups: [
      {
        kind: 'new',
        items: [
          'Journal des versions intégré au jeu, accessible depuis le menu et le pied de page.',
          'Préchargement discret des boosters et de la collection après l’accueil.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Chargement initial réduit d’environ 38 % (JS + CSS).',
          'Les graphiques ne sont téléchargés que sur les fiches de cartes.',
          'Calculs de collection limités à la vue affichée, grille ou album.',
          'Moins d’effets coûteux sur mobile : flous décoratifs et longues animations allégés.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'La simulation est mise en pause lorsque l’onglet est masqué.',
          'Navigation fiabilisée : une seule page reste affichée même en enchaînant les écrans.',
        ],
      },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-08',
    title: 'Le code caché',
    summary: 'Un code secret fait son apparition dans les paramètres.',
    groups: [
      {
        kind: 'new',
        items: [
          'Zone Code secret dans les paramètres.',
          'Le portefeuille illimité affiche ∞ F1C et reste actif après rechargement.',
        ],
      },
      {
        kind: 'improved',
        items: ['Les valeurs infinies sont formatées proprement dans l’en-tête, la collection et le marché.'],
      },
      {
        kind: 'fixed',
        items: ['Le portefeuille conserve son état illimité après un achat ou un rechargement.'],
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-08',
    title: 'Boosters à déchirer',
    summary: 'L’ouverture des boosters devient tactile, sonore et animée.',
    groups: [
      {
        kind: 'new',
        items: [
          'Déchirer un booster au glissement ou au clic.',
          'Cartes face cachée à retourner une par une.',
          'Sons procéduraux et bouton muet mémorisé.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Burst aux bords déchiquetés et effets de révélation retravaillés.',
          'Booster ULTRA à 5 000 F1C et cinq cartes par ouverture.',
        ],
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-08',
    title: 'Lancement de F1 LEGENDS',
    summary: 'La collection ultime de Formule 1 ouvre ses portes.',
    groups: [
      {
        kind: 'new',
        items: [
          '1 150 cartes retraçant l’histoire de la Formule 1.',
          'Boosters, marché, enchères et échanges entre collectionneurs.',
          'Statistiques, Panthéon, collection Meme et objectifs de collection.',
          'Sauvegarde locale IndexedDB, export/import JSON et support hors ligne.',
        ],
      },
    ],
  },
];
