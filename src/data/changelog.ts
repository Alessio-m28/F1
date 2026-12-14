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
export const APP_VERSION = '2.36.0';

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '2.36.0',
    date: '2026-12-11',
    title: 'Grand Prix du week-end',
    summary:
      'Un événement hebdomadaire arrive : un circuit, trois manches et un classement contre les collectionneurs. Il se renouvelle chaque lundi.',
    groups: [
      {
        kind: 'new',
        items: [
          'La page Grand Prix du week-end suit trois manches : essais, sprint et course.',
          'Chaque manche a un objectif simple (boosters, ventes, achats) et verse des points au classement.',
          'Manche 1 : 3 000 F1C. Manche 2 : un booster bonus. Manche 3 : une carte exclusive en finition Signature.',
          'Le classement place votre nom face aux dix collectionneurs du jeu, avec une position mise à jour en direct.',
          'Le circuit tourne chaque lundi, avec un nouveau tracé, de nouvelles manches et de nouvelles récompenses.',
        ],
      },
    ],
  },
  {
    version: '2.35.0',
    date: '2026-12-11',
    title: 'Fiches de booster plus courtes',
    summary:
      'Les fiches Classique et ULTRA vont droit au but : le nom, les chiffres et les boutons, sans le paragraphe de présentation.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Les descriptions sous les noms des boosters Classique et ULTRA sont retirées.',
          'Les caractéristiques (cartes, garantie, éligibles, prix) et les chances restent affichées.',
        ],
      },
    ],
  },
  {
    version: '2.34.0',
    date: '2026-12-10',
    title: 'Le logo du site devient l’icône',
    summary:
      'L’onglet du navigateur, l’écran d’accueil du téléphone et les notifications reprennent le logo F1 LEGENDS affiché en haut du site.',
    groups: [
      {
        kind: 'improved',
        items: [
          'La favicon montre le F argenté et le 1 rouge du logo, avec l’arc rouge au-dessus.',
          'Même logo sur la tuile sombre à damier, pour rester lisible dans un petit onglet.',
          'L’icône du téléphone, l’icône Apple et les notifications utilisent cette nouvelle image.',
        ],
      },
    ],
  },
  {
    version: '2.33.0',
    date: '2026-12-10',
    title: 'Notification quand une carte se vend',
    summary:
      'Quand un collectionneur achète une de vos cartes, au marché comme aux enchères, une notification arrive dans la cloche et sur votre téléphone.',
    groups: [
      {
        kind: 'new',
        items: [
          'Une vente au marché envoie une notification avec le nom de l’acheteur, le prix payé et le net reçu.',
          'Une enchère vendue, par achat immédiat ou à la clôture, envoie aussi cette notification.',
          'La cloche garde un message vert « Vente » ; un appui ouvre le marché.',
          'Si les notifications du téléphone sont activées, le message arrive aussi dans la barre du téléphone.',
        ],
      },
    ],
  },
  {
    version: '2.32.0',
    date: '2026-12-10',
    title: 'Variantes visibles, tampon obligatoire',
    summary:
      'Le tampon des variantes ne peut plus être passé, et la finition apparaît dans le catalogue, la collection et le récapitulatif du booster.',
    groups: [
      {
        kind: 'new',
        items: [
          'Le tampon d’une variante se joue en entier : un clic rapide, la touche Entrée ou « Tout révéler » ne peuvent plus le couper.',
          '« Tout révéler » s’arrête sur une carte variante pour laisser le tampon se poser, puis la révélation continue.',
          'Le catalogue affiche la meilleure finition possédée, avec un filtre Variantes pour retrouver ces cartes.',
          'L’album de collection affiche aussi la meilleure variante possédée sur la carte.',
          'Le récapitulatif du booster montre la variante de chaque carte, son badge et le nombre de variantes.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Pendant le tampon, les boutons se bloquent et le texte indique que la variante se pose.',
        ],
      },
    ],
  },
  {
    version: '2.31.0',
    date: '2026-12-10',
    title: 'Nouvelle icône du site',
    summary:
      'La photo de profil du site change : monogramme F1 plus grand, chrome et rouge, avec un damier en fondu et un liseré rouge.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouvelle icône : le F1 occupe toute la vignette, avec une bande rouge en biais.',
          'Le damier reste visible en bas et un liseré rouge borde la vignette.',
          'La nouvelle icône sert dans l’onglet, sur l’écran d’accueil du téléphone et pour les notifications.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Le cache du site est renouvelé : l’ancienne icône ne reste plus affichée après la mise à jour.',
        ],
      },
    ],
  },
  {
    version: '2.30.0',
    date: '2026-12-10',
    title: 'Les bots achètent vos cartes',
    summary:
      'Les collectionneurs simulés achètent maintenant vos annonces du marché et vos lots aux enchères.',
    groups: [
      {
        kind: 'new',
        items: [
          'Les bots achètent les cartes que vous mettez en vente, au prix affiché.',
          'Vous recevez le net après commission, comme pour une vente classique.',
          'Ils enchérissent sur vos lots et peuvent payer le prix d’achat immédiat.',
          'Chaque vente apparaît dans le journal d’activité et dans l’historique des prix.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les bots préfèrent les cartes qu’ils ne possèdent pas encore.',
          'Un prix correct se vend vite ; un prix très élevé fait attendre plus longtemps.',
        ],
      },
    ],
  },
  {
    version: '2.29.0',
    date: '2026-12-10',
    title: 'Calendrier de l’avent',
    summary:
      'Nouvel événement de Noël : une case par jour jusqu’au 24 décembre, avec des crédits, des boosters bonus et des cartes rares. Tous les comptes repartent de zéro pour l’occasion.',
    groups: [
      {
        kind: 'new',
        items: [
          'Une page Calendrier de l’avent avec 24 cases à ouvrir.',
          'Chaque case donne un cadeau : crédits, boosters bonus ou carte Épique / Légendaire.',
          'La case du jour est mise en avant, et un compteur suit les cadeaux encore disponibles.',
          'Une carte accueil mène au calendrier pendant le mois de décembre.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Tous les comptes sont remis à zéro : collection, crédits, succès, missions et progression repartent de zéro.',
          'Les anciennes sauvegardes de la saison précédente ne sont plus chargées.',
        ],
      },
    ],
  },
  {
    version: '2.28.0',
    date: '2026-12-10',
    title: 'Missions quotidiennes et hebdomadaires',
    summary:
      'Trois missions par jour et trois par semaine. Chaque mission terminée donne un booster bonus, et les missions difficiles en donnent plus.',
    groups: [
      {
        kind: 'new',
        items: [
          'Trois missions quotidiennes courtes, renouvelées chaque minuit.',
          'Trois missions hebdomadaires plus dures, renouvelées le lundi.',
          'Chaque mission terminée rapporte 1 à 3 boosters bonus selon sa difficulté.',
          'Une nouvelle page Missions montre la progression et le bouton de récompense.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le booster bonus reprend les chances d’un ULTRA : 5 cartes et une Légendaire garantie.',
          'Les boosters bonus s’ouvrent depuis la page Boosters, sans crédits et sans utiliser le timer.',
          'Les missions se débloquent toutes seules à partir des statistiques de la partie.',
        ],
      },
    ],
  },
  {
    version: '2.27.0',
    date: '2026-12-10',
    title: 'Les bots choisissent leurs cartes',
    summary:
      'Dans la place des échanges, chaque bot choisit la carte qu’il donne et les cartes qu’il veut dans votre collection.',
    groups: [
      {
        kind: 'new',
        items: [
          'Le bot sélectionne une carte de sa collection et les cartes qu’il veut chez vous.',
          'Si une seule carte ne suffit pas, il en demande deux ou trois pour équilibrer l’échange.',
          'Les cartes choisies par le bot s’affichent dans l’offre, puis dans l’échange déjà rempli.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le bot préfère les cartes qu’il ne possède pas encore.',
          'Les offres se recalculent quand votre collection change.',
        ],
      },
    ],
  },
  {
    version: '2.26.0',
    date: '2026-12-10',
    title: 'Le tampon des variantes',
    summary:
      'Une variante n’est plus seulement une étiquette : après le retournement de la carte, un tampon vient marquer la finition sur l’image.',
    groups: [
      {
        kind: 'new',
        items: [
          'Retournez une carte variante : un demi-seconde plus tard, un tampon coloré se pose sur l’image.',
          'Le tampon porte le nom de la finition (Chrome, Gold, Rainbow, Carbon, Signature, Vintage, Black Edition, One of One).',
          'Un anneau d’onde accompagne l’impact du tampon.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le cadre de la variante s’affiche aussi sur la carte pendant la révélation.',
          'Le tampon reste en place après son atterrissage.',
        ],
      },
    ],
  },
  {
    version: '2.25.0',
    date: '2026-12-10',
    title: 'Variantes de cartes',
    summary:
      'Huit finitions rares peuvent tomber sur n’importe quelle carte : Chrome, Gold, Rainbow, Carbon, Signature, Vintage, Black Edition et One of One.',
    groups: [
      {
        kind: 'new',
        items: [
          'Chrome : bande de métal poli sur le cadre.',
          'Gold : cadre doré et halo chaud.',
          'Rainbow : reflets arc-en-ciel sur l’image.',
          'Carbon : texture carbone et liseré acier.',
          'Signature : cadre ivoire avec la griffe F1 Legends.',
          'Vintage : image sépia et bord vieux papier.',
          'Black Edition : cadre noir mat et liseré blanc.',
          'One of One : sceau rouge de la carte unique.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les variantes sont rares : environ 2 cartes sur 100, et One of One reste sous 1 sur 10 000.',
          'La variante s’affiche sur la carte, dans la collection et sur la fiche, avec une alerte à l’ouverture.',
          'Deux exemplaires de la même carte peuvent avoir deux finitions différentes.',
        ],
      },
    ],
  },
  {
    version: '2.24.0',
    date: '2026-12-10',
    title: 'Les bots échangent entre eux',
    summary:
      'Deux bots peuvent maintenant conclure un vrai échange dans le paddock, et la discussion suit le fil du marché.',
    groups: [
      {
        kind: 'new',
        items: [
          'Quand le salon est calme, deux bots échangent une carte de valeur proche.',
          'Les deux collections changent vraiment : la carte part chez l’un et l’autre carte part chez l’autre.',
          'L’échange apparaît dans le salon, dans l’activité du paddock et dans votre activité de jeu.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le bouton des offres dit « Échanger » et ouvre l’échange au centre de l’écran.',
        ],
      },
    ],
  },
  {
    version: '2.23.0',
    date: '2026-12-10',
    title: 'Logo F1 LEGEND et jeton doré',
    summary:
      'Le jeu prend le logo F1 LEGEND, argent et rouge, et les crédits F1C deviennent une médaille dorée à couronne de laurier.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouveau logo : monogramme F1 argent et rouge, arc de compteur et drapeau à damier.',
          'Nouveau jeton F1C : médaille dorée avec couronne de laurier, damier central et étoiles.',
          'Le nouveau logo sert aussi d’icône d’application et d’écran de chargement.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le nom du jeu s’affiche en lettres argentées italiques avec un filet rouge, comme le logo.',
        ],
      },
    ],
  },
  {
    version: '2.22.0',
    date: '2026-12-09',
    title: 'Réponses, fils et offres des bots',
    summary:
      'Répondez à un message précis, les bots suivent le fil entre eux, et ils proposent maintenant des échanges dans la place des échanges.',
    groups: [
      {
        kind: 'new',
        items: [
          'Glissez un message vers la droite pour y répondre, ou utilisez le bouton de réponse.',
          'Le bot reprend le message cité pour répondre dans le bon contexte.',
          'Quand le salon est calme, les bots se répondent entre eux et gardent le fil.',
          'Les bots proposent des échanges dans la place des échanges, avec les deux cartes déjà choisies.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'La citation reste visible dans le fil, même après plusieurs messages.',
          'Les offres des bots respectent le seuil d’échange et évitent les cartes déjà engagées.',
          'Le bouton de réponse reste accessible sur mobile et au clavier.',
        ],
      },
    ],
  },
  {
    version: '2.21.0',
    date: '2026-12-09',
    title: 'Identité racing et place des échanges',
    summary:
      'Le jeu change d’icône, les crédits F1C ont leur jeton, et le paddock affiche les cartes que vous cherchez ou que vous tradez.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouvelle icône de jeu : casque de course et drapeau à damier.',
          'Nouveau jeton F1C doré et rouge pour le portefeuille et les prix.',
          'Place des échanges dans le paddock : je cherche cette carte, je trade cette carte.',
          'Un clic sur une carte cherchée ouvre un échange avec le bot qui la possède.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les listes du paddock restent enregistrées sur l’appareil.',
          'La recherche de cartes filtre tout le catalogue ou votre collection.',
          'Les cartes choisies arrivent déjà sélectionnées dans le panneau d’échange.',
        ],
      },
    ],
  },
  {
    version: '2.20.0',
    date: '2026-12-09',
    title: 'Échanges directs dans le paddock',
    summary:
      'Les bots parlent avec plus de contexte et vous pouvez proposer un échange sans quitter la discussion.',
    groups: [
      {
        kind: 'new',
        items: [
          'Un bouton Échanger ouvre un sélecteur de cartes directement sous le salon.',
          'La proposition et la réponse du bot restent dans la discussion.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les bots rebondissent sur les cartes de la conversation et sur leurs favoris.',
          'Le bot répond en quelques secondes ; la proposition reste aussi dans Échanges.',
        ],
      },
    ],
  },
  {
    version: '2.19.4',
    date: '2026-12-09',
    title: 'Dos de carte raccordé au style du jeu',
    summary: 'Le dos reprend le bloc F1 LEGENDS, les damiers et les éclairs rouges du booster.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Le logo F1 LEGENDS du booster remplace le pictogramme de voiture.',
          'Les damiers et les éclairs rouges du booster habillent le dos.',
          'Le cadre métallique et la série du booster rapprochent le dos des cartes.',
        ],
      },
    ],
  },
  {
    version: '2.19.3',
    date: '2026-12-09',
    title: 'Sceau du booster adouci',
    summary:
      'Le bord métallique et la bande du sceau font moins penser à une fermeture éclair.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Le bord cranté du booster devient un foil lisse avec de fines rainures.',
          'La bande du sceau perd ses dents rouges et ses stries ; elle garde une simple ligne rouge.',
          'L’onglet rouge est simplifié.',
        ],
      },
    ],
  },
  {
    version: '2.19.2',
    date: '2026-12-09',
    title: 'Ouverture du booster plus fluide',
    summary:
      'La bande du sceau termine sa course, puis les cartes arrivent plus lentement avec un éclat de lumière.',
    groups: [
      {
        kind: 'improved',
        items: [
          'La bande du sceau part complètement avant l’arrivée des cartes, avec une traînée lumineuse et une onde de choc.',
          'Les cartes sont distribuées plus lentement, avec un éclat de lumière au moment où la première carte sort.',
          'Le passage du booster aux cartes n’a plus de coupure et le bouton d’ouverture s’efface pendant la sortie de la bande.',
        ],
      },
    ],
  },
  {
    version: '2.19.1',
    date: '2026-12-09',
    title: 'Portraits de directeurs recadrés',
    summary:
      'Les portraits de Directeurs gardent le visage entier sur téléphone, et les cartes manquantes du Panthéon restent lisibles.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Les portraits de Directeurs ne coupent plus le haut du crâne.',
          'Les petites cartes de Directeurs affichent Titres et Nationalité, sans texte coupé, et la valeur reste sur une ligne.',
          'Les cartes manquantes de la section Les patrons ne sont plus assombries : le ruban « MANQUANTE » suffit à les identifier.',
        ],
      },
    ],
  },
  {
    version: '2.19.0',
    date: '2026-12-09',
    title: '1 048 nouvelles cartes',
    summary:
      'Le catalogue passe de 1 160 à 2 208 cartes, avec des associations pilote-écurie, des livrées par pilote et des virages nommés.',
    groups: [
      {
        kind: 'new',
        items: [
          '689 cartes Pilote × Écurie : une pour chaque association réelle de la base.',
          '157 cartes Livrée × Pilote : chaque pilote qui a couru la voiture a sa carte.',
          '202 cartes de virages nommés, avec leur circuit et leur tracé.',
          'Chaque nouvelle carte porte son association dans son nom : pilote + écurie, pilote + voiture, virage + circuit.',
          'Le catalogue passe de 1 160 à 2 208 cartes. Les boosters et le marché les incluent ; chaque carte d’origine devient plus rare.',
        ],
      },
    ],
  },
  {
    version: '2.18.0',
    date: '2026-12-09',
    title: 'L’argent devient plus rare',
    summary:
      'Les primes, le rachat des doublons et les ventes rapportent moins. Le portefeuille de départ baisse aussi.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Le portefeuille de départ passe de 5 000 à 1 000 F1C.',
          'Le rachat immédiat des doublons passe de 72 % à 30 % de la cote.',
          'La commission du marché et des enchères passe de 5 % à 15 %.',
          'Les primes de succès sont réduites de 65 %.',
          'Les offres d’échange des collectionneurs proposent 45 à 60 % de la valeur au lieu de 90 à 120 %.',
          'Les soldes existants ne baissent pas. Les primes déjà encaissées restent acquises ; les primes en attente suivent le nouveau barème.',
        ],
      },
    ],
  },
  {
    version: '2.17.1',
    date: '2026-12-09',
    title: 'Des succès atteignables et mieux classés',
    summary:
      'Les deux objectifs meme sans source d’acquisition sont remplacés ; les cartes obtenues et les gains sont classés au bon endroit.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Les succès des 50 et 100 memes, sans source d’acquisition, sont remplacés par 200 pilotes et 50 circuits.',
          'Les cartes obtenues comptent maintenant dans Collection, et les gains totaux dans Portefeuille.',
          'La valeur catalogue des tirages à 50 000 et 100 000 F1C est maintenant précisée.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les primes des paliers élevés (unique, boosters, échanges, âge) augmentent avec la difficulté.',
        ],
      },
    ],
  },
  {
    version: '2.17.0',
    date: '2026-12-09',
    title: '100 nouveaux succès',
    summary:
      'Le jeu passe de 100 à 200 succès : livrées, patrons, cartes mythiques, boosters ULTRA, marché et paddock ont leurs propres objectifs.',
    groups: [
      {
        kind: 'new',
        items: [
          '100 succès inédits, tous calculés à partir de la sauvegarde.',
          'Des objectifs pour les livrées, les directeurs, les écuries mythiques et les circuits légendaires.',
          'Des succès pour les cartes de Fangio, Clark, Senna, Schumacher, Prost, Lauda, Stewart, Hamilton, Verstappen et Ascari.',
          'Des paliers pour les boosters Classique et ULTRA, le marché, les enchères, les échanges, les amis et le portefeuille.',
          'Chaque nouveau succès donne une prime en F1C, de 300 à 16 000 selon la difficulté.',
        ],
      },
    ],
  },
  {
    version: '2.16.1',
    date: '2026-12-09',
    title: 'Le sceau reste visible quand il se déchire',
    summary:
      'La languette et le pli sortent du booster, et les cartes apparaissent dans l’ouverture.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'La languette rouge et le pli restent visibles pendant toute la déchirure.',
          'L’intérieur du booster montre des dos de cartes, plus une surface blanche.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le booster a une tranche et une ombre qui lui donnent du volume.',
        ],
      },
    ],
  },
  {
    version: '2.16.0',
    date: '2026-12-09',
    title: 'Le sceau du booster est refait',
    summary:
      'Nouveau sceau métallique, languette rouge et déchirure en 3D.',
    groups: [
      {
        kind: 'new',
        items: [
          'Nouveau sceau : aluminium brossé (ou or pour l’ULTRA), languette rouge, hologramme et ligne de déchirure.',
          'Le sceau se plie en 3D, laisse voir les cartes à l’intérieur et se détache d’un coup.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le geste est plus lisible : la languette suit le doigt et la déchirure reste nette.',
        ],
      },
    ],
  },
  {
    version: '2.15.1',
    date: '2026-12-09',
    title: 'La progression compte les patrons',
    summary:
      'Le panneau de progression inclut les dix directeurs.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'La progression de la collection affiche les Directeurs et le total correspond au catalogue.',
        ],
      },
    ],
  },
  {
    version: '2.15.0',
    date: '2026-12-09',
    title: 'Les patrons entrent au catalogue',
    summary:
      'Dix directeurs d’écurie rejoignent la collection, avec leurs portraits.',
    groups: [
      {
        kind: 'new',
        items: [
          'Dix cartes Directeur : Enzo Ferrari, Colin Chapman, Frank Williams, Ron Dennis, Jean Todt, Flavio Briatore, Ken Tyrrell, Eddie Jordan, Christian Horner et Toto Wolff.',
          'Les directeurs apparaissent dans les boosters Classique, ULTRA et Constructeurs.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Nouveau filtre « Directeur » dans la collection et le marché, et une section « Les patrons » au Panthéon.',
        ],
      },
    ],
  },
  {
    version: '2.14.2',
    date: '2026-12-09',
    title: 'Cartes à nouveau lisibles',
    summary:
      'Le voile blanc qui recouvrait les cartes rares dans les grilles est retiré.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Les cartes Légendaire, Mythique et Iconique ne sont plus recouvertes d’un voile blanc dans la collection, le Panthéon et les autres grilles.',
        ],
      },
    ],
  },
  {
    version: '2.14.1',
    date: '2026-12-09',
    title: 'Le booster garde son reflet',
    summary:
      'Le geste passe par le booster lui-même, qui retrouve son relief sous le curseur.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Le booster penche et s’éclaire de nouveau sous le curseur.',
          'L’indicateur d’écriture s’efface quand la file de réponses est pleine.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Un seul contrôle pour ouvrir : le booster entier, avec curseur et anneau de focus.',
        ],
      },
    ],
  },
  {
    version: '2.14.0',
    date: '2026-12-09',
    title: 'Ouvre le booster d’un geste',
    summary:
      'Tout le booster est maintenant une poignée : un appui l’ouvre, un glissement tire la bande.',
    groups: [
      {
        kind: 'new',
        items: [
          'Appuie n’importe où sur le booster pour l’ouvrir, ou glisse-le vers la droite pour tirer la bande.',
          'Un repère « Appuie pour ouvrir » montre le geste sur le booster.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'La bande reste sous le doigt même si le doigt quitte le booster pendant le geste.',
          'Le bouton sous le booster s’appelle maintenant « Ouvrir le booster ».',
        ],
      },
    ],
  },
  {
    version: '2.13.1',
    date: '2026-12-09',
    title: 'Une réponse qui ne se perd pas',
    summary:
      'Le bot qui remplace un bot parti porte bien la réponse, et les phrases locales sont mieux ponctuées.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Un bot qui part pendant que l’IA réfléchit ne bloque plus la réponse : un autre bot la porte.',
          'L’indicateur « écrit… » s’efface avec le bot remplacé.',
          'Une phrase locale sans point reçoit une ponctuation avant la question de relance.',
        ],
      },
    ],
  },
  {
    version: '2.13.0',
    date: '2026-12-09',
    title: 'Le paddock répond, le zip brille',
    summary:
      'Chaque message reçoit une réponse, et la bande du booster devient une vraie bande de tirage.',
    groups: [
      {
        kind: 'new',
        items: [
          'Chaque message écrit dans le paddock reçoit au moins une réponse.',
          'Le bot montre qu’il écrit pendant que l’IA réfléchit.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Bande du booster : métal satiné, onglet rouge net, texte lisible et rayures discrètes.',
          'Les bots arrêtent le bavardage automatique 12 s après votre message.',
        ],
      },
    ],
  },
  {
    version: '2.12.0',
    date: '2026-12-09',
    title: 'Un bouton pour l’IA',
    summary:
      'Un seul bouton active une vraie IA dans le paddock. Aucun compte et aucune clé.',
    groups: [
      {
        kind: 'new',
        items: [
          'Bouton « Activer l’IA » dans le paddock : un appui suffit.',
          'Les bots répondent avec une vraie IA quand elle est disponible, sinon avec leurs réponses locales.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le compte Puter, la clé et le panneau de réglage sont retirés.',
        ],
      },
    ],
  },
  {
    version: '2.11.1',
    date: '2026-12-09',
    title: 'Plus de secousse sur les grosses cartes',
    summary:
      'La secousse de l’écran est retirée pour les cartes Légendaire et plus.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'L’écran ne tremble plus après le retournement d’une Légendaire, Mythique ou Iconique.',
          'Le reste du retournement ne change pas : lumière, son, particules et carte restent identiques.',
        ],
      },
    ],
  },
  {
    version: '2.11.0',
    date: '2026-12-09',
    title: 'L’IA du paddock sans clé',
    summary:
      'Les bots passent par Puter : une connexion, pas de clé à copier.',
    groups: [
      {
        kind: 'new',
        items: [
          'Bouton « Se connecter avec Puter » dans le paddock : créez un compte gratuit ou connectez-vous.',
          'Chaque joueur utilise son propre compte Puter. L’application ne stocke aucune clé.',
          'Le script Puter ne se charge que quand vous activez l’IA.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Sans connexion, avec une session expirée ou sans crédit, les bots gardent leurs réponses locales.',
        ],
      },
    ],
  },
  {
    version: '2.10.1',
    date: '2026-12-09',
    title: 'Les photos arrivent avant le retournement',
    summary:
      'Les photos des cinq cartes sont chargées et décodées dès l’ouverture du booster.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Plus d’image vide sur les cartes après la première : toutes les photos sont prêtes avant le premier retournement.',
          'La face de la carte reste peinte pendant la première moitié du retournement, même sur un téléphone lent.',
        ],
      },
    ],
  },
  {
    version: '2.10.0',
    date: '2026-12-09',
    title: 'Une vraie IA dans le paddock',
    summary:
      'Les bots peuvent maintenant tenir une discussion avec Gemini. La clé reste sur votre appareil, et les réponses locales restent le filet de sécurité.',
    groups: [
      {
        kind: 'new',
        items: [
          'Bouton « Activer l’IA » dans le paddock : collez une clé Google AI Studio gratuite.',
          'Chaque bot garde sa personnalité, ses favoris et son ton, et suit les derniers messages.',
          'La clé est vérifiée avant d’être enregistrée, et ne quitte pas ce navigateur.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Sans clé, avec une clé refusée ou un quota plein, les bots répondent comme avant.',
          'Dans un salon partagé, la clé de l’hôte sert au salon.',
        ],
      },
    ],
  },
  {
    version: '2.9.1',
    date: '2026-12-09',
    title: 'Le retournement sans clignotement',
    summary:
      'Une seule face de la carte est visible pendant chaque moitié du retournement.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Les deux faces ne se disputent plus les mêmes pixels au milieu du retournement.',
          'Les deux faces restent prêtes dans la carte, pour éviter une image noire sur les téléphones lents.',
        ],
      },
    ],
  },
  {
    version: '2.9.0',
    date: '2026-12-09',
    title: 'Le paddock vous répond',
    summary:
      'Les bots du paddock suivent la conversation, parlent F1 et répondent à vos questions au lieu de répéter des phrases.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Les bots se souviennent des derniers messages : « et pourquoi ? » ou « et toi ? » continuent le sujet.',
          'Ils parlent pilotes, écuries, circuits, saisons et collection, avec une opinion et une question en retour.',
          'Ils répondent toujours à une question directe, et le bot que vous nommez est celui qui répond.',
          'Ils évitent de répéter la même phrase et citent votre carte de vitrine.',
        ],
      },
    ],
  },
  {
    version: '2.8.1',
    date: '2026-12-09',
    title: 'Amis et échanges plus rapides',
    summary:
      'Les pages Amis et Échanges sont prêtes avant le clic, et le Paddock ne retarde plus l’affichage de la liste d’amis.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Les pages Amis et Échanges se chargent en arrière-plan après l’accueil : elles s’ouvrent sans attendre le réseau.',
          'Le bouton Échanger précharge la page d’échange dès que le doigt la touche.',
          'Le Paddock se connecte 0,9 s après l’affichage de la page Amis, au lieu de travailler pendant le rendu.',
        ],
      },
    ],
  },
  {
    version: '2.8.0',
    date: '2026-12-09',
    title: 'Un vrai paquet, plus vite',
    summary:
      'L’ouverture va droit au but : la bande se déchire plus vite, les cartes sortent en 1,1 s et la mise en scène garde le papier, pas les effets de machine à sous.',
    groups: [
      {
        kind: 'improved',
        items: [
          'La bande finit de se déchirer en 0,3 s et le booster s’ouvre 160 ms plus tôt.',
          'Les cinq cartes sortent en 1,1 s au lieu de 1,8 s, avec un geste plus court.',
          'La lumière derrière les cartes ne pulse plus : une lueur fixe, comme un reflet de plafonnier.',
          'Le cliquetis de pièce à chaque carte est supprimé ; il reste le papier, le retournement et la signature de rareté.',
          'La secousse d’écran est réservée aux Mythiques et aux Iconiques, et plus discrète.',
        ],
      },
      {
        kind: 'new',
        items: ['La secousse et la lumière respirent moins : la carte reste le sujet. Le doigt de départ de la bande est conservé.'],
      },
    ],
  },
  {
    version: '2.7.2',
    date: '2026-12-09',
    title: 'Le retournement net',
    summary:
      'La carte ne clignote plus vers un écran noir pendant le retournement : les deux faces sont séparées et les effets lourds attendent que la carte soit posée.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'La face de la carte est légèrement décollée du dos : plus de bagarre entre les deux faces pendant la rotation.',
          'La lumière et le reflet de la face sont chargés avant le retournement au lieu d’apparaître au milieu.',
          'La secousse d’écran attend que la carte soit posée, au lieu de secouer la scène pendant la rotation 3D.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Les particules et le halo de rareté démarrent 220 ms après le retournement.',
          'La carte révélée ne cumule plus deux inclinaisons 3D différentes.',
        ],
      },
    ],
  },
  {
    version: '2.7.1',
    date: '2026-12-09',
    title: 'Les cartes passent entre amis',
    summary:
      'Un ami ajouté par identifiant peut maintenant recevoir des cartes et des crédits avec un code, sans compte ni serveur. Vous pouvez aussi recevoir les siens.',
    groups: [
      {
        kind: 'new',
        items: [
          'Chaque ami réel a un bouton cadeau : choisissez jusqu’à 6 cartes et des crédits, puis partagez le code F1GIFT.',
          'Un panneau « Échange par code » reçoit les codes : aperçu de l’expéditeur, des cartes et des crédits avant de confirmer.',
          'Un code reçu est mémorisé : la même sauvegarde ne peut pas le recevoir deux fois.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Les amis ajoutés par identifiant n’avaient aucun moyen de s’envoyer des cartes : les échanges entre amis fonctionnent maintenant.',
          'Les cartes et crédits offerts quittent la collection au moment où le code est créé, et jamais deux fois.',
        ],
      },
    ],
  },
  {
    version: '2.7.0',
    date: '2026-12-09',
    title: 'Le booster prend vie',
    summary:
      'L’ouverture devient une vraie manipulation : le booster s’incline, la lumière glisse sur le foil, la bande se déchire et les cartes sortent avec de l’épaisseur.',
    groups: [
      {
        kind: 'new',
        items: [
          'La lumière de la pièce suit le curseur et le booster s’incline en 3D sous la souris.',
          'Une réflexion traverse le foil pendant la traction, avec deux plis qui se marquent au sommet.',
          'La bande se recourbe sur elle-même à son extrémité libre quand on tire.',
          'L’ouverture montre l’intérieur du booster : bords de cartes et lèvre déchirée irrégulière.',
          'La carte révélée s’incline vers le curseur et la lumière glisse sur sa surface.',
          'Les cartes distribuées ont une tranche visible, comme du vrai carton.',
          'Réglage du volume des sons dans le bouton son : de 0 à 100 %, mémorisé.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le booster ne s’envole plus vers le haut : il descend et rétrécit vers sa place de donneur, sans saut.',
          'Le doigt de départ disparaît dès que la traction commence.',
          'La secousse du sceau et les éclats de foil coûtent moins cher à dessiner.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Le son était muet tant qu’aucun volume n’avait été choisi : il démarre à 100 %.',
          'Un double appui ne peut plus retourner puis passer une carte en une seule fois.',
        ],
      },
    ],
  },
  {
    version: '2.6.3',
    date: '2026-12-09',
    title: 'Le suspense aux légendaires',
    summary:
      'Les cartes courantes se retournent tout de suite. Le petit temps de suspense est réservé aux Légendaires et plus, et il dure moins longtemps.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Le suspense ne se joue plus que sur Légendaire, Mythique et Iconique : 170 à 220 ms au lieu de 240 à 300 ms.',
          'Les autres cartes se retournent dès l’appui, sans attente : une ouverture de cinq cartes va plus vite.',
          'Le retournement des cartes courantes est plus vif, et un reflet rapide balaie les cartes Épiques et plus.',
        ],
      },
      {
        kind: 'new',
        items: [
          'Le booster tressaute à chaque carte qui sort : les cartes semblent vraiment lancées hors de l’emballage.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'La bande du haut ne redessine plus son pli qu’une fois par image, même quand le doigt glisse très vite : moins de travail pendant la traction.',
        ],
      },
    ],
  },
  {
    version: '2.6.2',
    date: '2026-12-09',
    title: 'La bande se plie',
    summary:
      'La bande du haut n’est plus une image rigide : elle se plie à mesure que le doigt la tire, et se courbe de plus en plus avant de lâcher.',
    groups: [
      {
        kind: 'improved',
        items: [
          'La bande est dessinée comme un ruban : son extrémité libre descend de plus en plus, jusqu’à 32 px, au lieu de glisser à plat.',
          'Le pli suit le doigt à chaque pour cent de traction, puis la bande se détend d’un coup quand le sceau casse.',
          'Les mots imprimés, les losanges, le onglet rouge et son ombre suivent la courbe : le pli se voit même sur un petit écran.',
        ],
      },
    ],
  },
  {
    version: '2.6.1',
    date: '2026-12-09',
    title: 'Ouvertures fluides',
    summary:
      'L’ouverture des boosters ne saccade plus : le jeu fait deux fois moins de travail pendant la cérémonie, sans rien retirer aux effets.',
    groups: [
      {
        kind: 'fixed',
        items: [
          'Les effets de révélation étaient dessinés deux fois : une seule copie reste à l’écran, ce qui divise par deux le coût de chaque carte retournée.',
          'Les brillances et balayages qui tournaient en boucle sur les boosters et les cartes sont mis en pause pendant la cérémonie.',
          'Les particules de rareté et le halo de la carte face cachée ne tournent plus en boucle : ils jouent une fois, au bon moment.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Moins de flous et de masques coûteux à dessiner, donc plus d’images par seconde sur téléphone.',
          'Le compte à rebours des valeurs s’écrit directement à l’écran, sans redessiner la page à chaque image.',
          'Le retournement arrive plus vite après l’appui : 120 à 300 ms selon la rareté, au lieu de 220 à 550 ms.',
        ],
      },
    ],
  },
  {
    version: '2.6.0',
    date: '2026-12-09',
    title: 'La bande qui lâche',
    summary:
      'Le glissement de la bande devient le moment fort de l’ouverture : le booster réagit à chaque pixel, le sceau casse à la moitié et l’emballage éclate.',
    groups: [
      {
        kind: 'new',
        items: [
          'Jauge de traction sous le booster : elle se remplit avec le doigt et marque le sceau à 52 %.',
          'Le booster réagit au glissement : il s’incline, se soulève, se comprime, et la fente s’agrandit avec la lumière à l’intérieur.',
          'Passé la moitié, le sceau casse : claquement, secousse, la bande file toute seule et l’emballage éclate en éclats de foil.',
          'Anneau de progression autour du doigt, éclats de foil arrachés pendant la traction et étoiles dans la fente.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Chaque traction donne un petit claquement et une vibration, de plus en plus forts à mesure que le sceau approche.',
          'Un appui sur la bande tire d’abord la moitié de la bande, puis laisse le sceau casser : plus de saut direct.',
          'Une traction trop courte revient en ressort au lieu de rester bloquée.',
        ],
      },
    ],
  },
  {
    version: '2.5.0',
    date: '2026-12-09',
    title: 'Ouvertures sous tension',
    summary:
      'L’ouverture d’un booster fait monter la pression : la carte face cachée s’illumine, vibre et charge avant de se retourner, puis la rareté arrive d’un coup. Le récapitulatif fête les gros tirages.',
    groups: [
      {
        kind: 'new',
        items: [
          'Suspense avant le retournement : la carte face cachée se charge, tremble et s’illumine un court instant. Plus la carte est rare, plus l’attente est longue.',
          'Halo sous la carte face cachée : une lueur dans la couleur de la rareté, de plus en plus forte à partir de Rare.',
          'Pluie de confettis sur le récapitulatif quand le meilleur tirage est Légendaire, Mythique ou Iconique.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le nom et la rareté de la carte arrivent d’un coup sec, avec la couleur de la rareté et un rebond.',
          'Nouveaux sons : montée de tension pendant la charge, et pièce brillante quand la valeur estimée s’affiche.',
          'Secousse d’écran dès les tirages Épiques, plus forte à partir de Légendaire.',
        ],
      },
    ],
  },
  {
    version: '2.4.0',
    date: '2026-12-09',
    title: 'Décorations de rareté',
    summary:
      'Le rond lumineux qui voilait le centre des cartes disparaît. Les raretés Légendaire, Mythique et Iconique gagnent des décorations à leur couleur, et l’illustration reste nette.',
    groups: [
      {
        kind: 'fixed',
        items: ['Le halo rond au centre des cartes est retiré : pilotes et monoplaces restent lisibles.'],
      },
      {
        kind: 'new',
        items: [
          'Décorations de rareté : liseré supérieur, rail latéral, lumière de bord et traînées de vitesse dans la couleur de la rareté, uniquement sur les cartes Légendaire, Mythique et Iconique.',
        ],
      },
    ],
  },
  {
    version: '2.3.0',
    date: '2026-12-09',
    title: 'Alertes du marché',
    summary:
      'Surveillez une carte : dès qu’une annonce apparaît au marché, la cloche et le téléphone donnent son prix. Les boosters passent aussi au format carré.',
    groups: [
      {
        kind: 'new',
        items: [
          'Surveillance d’une carte depuis sa fiche : chaque nouvelle annonce au marché crée une notification avec son prix et le nom du vendeur.',
          'Un appui sur la notification ouvre directement la fiche de la carte.',
        ],
      },
      {
        kind: 'improved',
        items: ['Les boosters sont maintenant carrés : leurs coins arrondis ont été retirés, le reste du visuel ne change pas.'],
      },
    ],
  },
  {
    version: '2.2.0',
    date: '2026-12-09',
    title: 'Le paddock dans votre poche',
    summary:
      'F1 LEGENDS prévient désormais votre téléphone comme une vraie application, et la brillance des cartes laisse enfin l’illustration respirer.',
    groups: [
      {
        kind: 'new',
        items: [
          'Notifications système sur le téléphone : activez-les depuis la cloche pour recevoir les mises à jour et l’alerte de réserve pleine.',
          'Un appui sur la notification ouvre directement la page Nouveautés ou Boosters.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'La brillance des cartes est bien plus discrète : le voile blanc ne masque plus les pilotes et les monoplaces.',
        ],
      },
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-08',
    title: 'Paddock connecté',
    summary:
      'Un centre de notifications suit les mises à jour et la réserve de boosters, le récapitulatif trie les cartes de la plus rare à la moins rare et l’accueil gagne en clarté.',
    groups: [
      {
        kind: 'new',
        items: [
          'Notifications dans l’application : cloche dans l’en-tête, messages de mise à jour et alerte quand les 20 boosters gratuits sont pleins.',
          'Les notifications sont conservées dans la sauvegarde, marquables comme lues une par une ou d’un coup.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Le récapitulatif d’ouverture classe les cartes de la plus rare à la moins rare.',
          'L’ordre de rareté est défini à un seul endroit et partagé par le catalogue, la collection, le marché et les récapitulatifs.',
          'L’effet brillant des cartes est plus discret, sans toucher aux couleurs ni aux cadres.',
          'Accueil allégé : les sections « Dernières cartes obtenues » et « Activité du marché » ont été retirées.',
        ],
      },
    ],
  },
  {
    version: '2.0.3',
    date: '2026-12-08',
    title: 'Les succès paient',
    summary:
      'Chaque succès débloqué verse désormais une prime en F1C, que vous récupérez vous-même, seul ou en un clic.',
    groups: [
      {
        kind: 'new',
        items: [
          'Les succès débloqués rapportent des F1C : bouton « Récupérer » sur chaque succès et « Tout récupérer » pour la totalité.',
          'Les montants augmentent avec la difficulté : de 250 F1C pour les premiers pas jusqu’à 15 000 F1C pour les objectifs extrêmes, en passant par les tirages rares.',
          'Un compteur doré sur l’onglet Succès signale les primes en attente.',
          'Un filtre « À récupérer » permet de retrouver rapidement les succès à encaisser.',
        ],
      },
    ],
  },
  {
    version: '2.0.2',
    date: '2026-12-08',
    title: 'Nouveaux boosters',
    summary:
      'Les boosters adoptent leur nouvel emballage scellé : foil noir, damier et éclairs rouges pour le Classique, déclinaison dorée pour l’ULTRA.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Nouvel emballage foil avec damiers de drapeau, éclairs rouges et logo F1 LEGENDS imprimé en grand.',
          'Le nom du booster est écrit sur la pochette : CLASSIQUE en blanc, ULTRA sur une déclinaison entièrement dorée.',
          'La bande de déchirure suit la finition du booster : argentée sur le Classique, bronze sombre sur l’ULTRA.',
        ],
      },
    ],
  },
  {
    version: '2.0.1',
    date: '2026-12-08',
    title: 'Ouvertures fluides',
    summary:
      'Les boosters en lot ne figent plus l’interface et la carte se retourne vraiment, recto et verso visibles pendant la rotation.',
    groups: [
      {
        kind: 'improved',
        items: [
          'Le retournement est une vraie rotation 3D : le dos et la face restent montés, la carte ne disparaît plus entre deux images.',
          'Le résumé d’un lot de 20 boosters arrive par vagues de cartes au lieu de tout monter d’un coup.',
          'Les vignettes de grille gardent leur foil mais mettent leurs animations en pause, ce qui supprime les micro-freezes pendant le défilement.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Ouverture de 20 boosters : plus de blocage au tirage ni au résumé des 100 cartes.',
          'Retournement de carte : la face n’est plus remplacée par un fondu, la rotation est continue et la carte atterrit légèrement relevée.',
        ],
      },
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-08',
    title: 'La collection prend vie',
    summary:
      'Refonte visuelle et d’animation complète : cartes physiques en 3D, matières holographiques par rareté, cérémonies de récompense et transitions de paddock.',
    groups: [
      {
        kind: 'new',
        items: [
          'Cartes multi-couches avec cadre métallique, grain carbone, reflets réactifs, foil prismatique et profondeur 3D au survol.',
          'Identité holographique distincte pour chaque rareté, de la finition satinée à l’anneau d’énergie légendaire et aux failles mythiques.',
          'Cérémonie de récompense cinématique pour les achats, les enchères remportées et les échanges conclus.',
          'Transitions de page directionnelles et wipes inspirés des écrans de chronométrage et du paddock.',
          'Compte à rebours d’enchère en tension dans la dernière minute, prix animés et célébration de victoire.',
          'Quatre chorégraphies de révélation de cartes, variées selon l’identité du tirage.',
          'Nouvelles préférences : réduction des particules, des flashs et des mouvements de caméra.',
        ],
      },
      {
        kind: 'improved',
        items: [
          'Ouverture de boosters : bandes cinéma, signature de rareté et sons dédiés aux tirages légendaires, mythiques et iconiques.',
          'La collection rejoue sa cascade d’apparition à chaque filtre, tri ou changement de vue.',
          'Les annonces du marché apparaissent et disparaissent avec une transition au lieu de sauter brutalement.',
          'Les cartes restent lisibles sur mobile : interaction tactile, reflets simplifiés et animations coûteuses désactivées.',
          'Toutes les nouvelles animations respectent les préférences système et les réglages du jeu.',
        ],
      },
      {
        kind: 'fixed',
        items: [
          'Aucun changement de logique de collection, de marché, d’enchère, d’échange ou de sauvegarde locale.',
          'Les effets plein écran peuvent être coupés séparément pour les joueurs sensibles à la lumière.',
        ],
      },
    ],
  },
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
