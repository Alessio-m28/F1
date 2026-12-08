# F1 LEGENDS — The Ultimate Card Collection

Un jeu de cartes à collectionner consacré à toute l'histoire de la Formule 1 (1950 → 2025) :
boosters, marché, enchères, échanges, statistiques de prix et collection personnelle.
Interface sombre premium, cartes à collectionner, photos Wikimedia Commons et illustrations originales.

**Stack** : React 18 · TypeScript · Vite 6 · Tailwind CSS 4 · Framer Motion · Recharts · IndexedDB · PeerJS

## Expérience visuelle

Les cartes sont des objets multi-couches : cadre métallique, grain carbone, profondeur 3D au survol ou au toucher,
foil prismatique réactif et identité propre à chaque rareté (satiné, anneau d’énergie, failles mythiques, lumière
iconique). Les ouvertures de boosters ajoutent bandes cinéma, signature sonore et quatre chorégraphies de révélation ;
les achats, enchères remportées et échanges conclus ont leur propre cérémonie.

Tout est réglable dans **Paramètres** : réduction des animations, des particules, des flashs et des mouvements de
caméra. Les préférences système `prefers-reduced-motion` sont respectées, et les longues grilles révèlent leurs cartes
au défilement plutôt que de lancer toutes les animations simultanément.

---

## Démarrage rapide

```bash
bun install        # ou npm install
bun run dev        # http://127.0.0.1:5173
bun run build      # typecheck + build de production dans dist/
bun run preview    # sert le build local
```

Aucun compte et aucune clé API. La collection, l'économie et la sauvegarde vivent dans le navigateur ; le **Paddock** ajoute un salon multijoueur pair-à-pair pour discuter et suivre l'activité des autres joueurs.

---

## Ce qui est réellement jouable

| Domaine | Fonctionnalités |
| --- | --- |
| **Tableau de bord** | portefeuille, valeur estimée de la collection, timer de boosters, dernières cartes, activité du marché, objectifs |
| **Boosters** | 7 séries (Classique, Légendes, Constructeurs, Circuits, Champions, Meme, Limité), probabilités configurables et affichées, animation d'ouverture en 4 phases avec effets par rareté |
| **Collection** | recherche, filtres rareté/catégorie/écurie, tri, favoris, doublons, vente groupée des doublons, album avec silhouettes manquantes, progression et objectifs |
| **Marché** | annonces, achat, vente, annulation, commission 5 %, filtres et tris, prix issus de l'offre et de la demande |
| **Enchères** | lots, offres minimales croissantes, achat immédiat, comptes à rebours, règlement automatique, remboursement des offres perdantes |
| **Échanges** | propositions entrantes/sortantes, sélection multi-cartes + crédits, confirmation en deux étapes, verrouillage anti-double-transaction |
| **Amis** | cercle persistant de collectionneurs, recherche, profils et vitrines, présence simulée, ajout/retrait, seuil d'échange privilégié à 97 % |
| **Paddock** | salon pair-à-pair, présence, chat en direct, profils partagés, flux des tirages/ventes/enchères/échanges, bots identifiés et fallback local |
| **Statistiques** | graphiques de prix 24 h / 7 j / 30 j / 90 j / tout, volumes, variations, classements marché |
| **Panthéon** | sélections pilotes, livrées, circuits et cartes de championnat |
| **Collection Meme** | 142 cartes humoristiques illustrées, progression et contexte factuel séparé de la blague |
| **Sauvegarde** | IndexedDB + préférences localStorage, export/import JSON, réinitialisation avec confirmation |

**Contenu** : 1 150 cartes générées à partir de **205 pilotes**, **62 écuries**, **80 circuits**, **78 livrées**
et **142 memes**, plus les cartes de champion du monde saison par saison.

---

## Raretés et économie

| Rareté | Couleur | Valeur plancher |
| --- | --- | --- |
| Common | gris | 18 F1C |
| Uncommon | vert | 55 F1C |
| Rare | bleu | 165 F1C |
| Epic | violet | 480 F1C |
| Legendary | or | 1 450 F1C |
| Mythic | rouge | 5 200 F1C |
| Iconic | holographique | 16 500 F1C |

Le prix d'une carte combine :

1. **valeur intrinsèque** — rareté + prestige historique (titres, victoires, podiums, poles, ancienneté) ;
2. **offre locale** — nombre d'annonces actives pour cette carte ;
3. **demande réelle** — transactions enregistrées pour cette carte sur 14 jours.

Aucun prix n'est aléatoire et **aucun historique n'est inventé** : sans transaction réelle, la fiche affiche
« données insuffisantes ».

### Boosters gratuits

- 1 ouverture toutes les **5 minutes**, réserve maximale de **20** ;
- compteur basé uniquement sur des timestamps Unix sauvegardés : fermer le navigateur, changer de fuseau ou
  d'heure ne crée pas d'ouvertures ;
- 5 ouvertures et 5 000 F1C offertes au premier lancement.

---

## Structure du projet

```
src/
  components/    # UI, cartes, artwork vectoriel, booster opening
  pages/         # pages (dashboard, packs, collection, marché, enchères, paddock…)
  data/          # datasets historiques + raretés + probabilités + catalogue
  services/      # état, économie, marché simulé, enchères, échanges, paddock, persistance
  hooks/         # store React, timer, préférences, connexion Paddock
  utils/         # formatage, RNG déterministe
  styles/        # (tokens Tailwind dans src/index.css)
docs/            # architecture, données, déploiement
.github/workflows/deploy.yml
```

Les données historiques sont **séparées du code** (`src/data/*.ts`). Les probabilités sont dans
`src/data/packs.ts`, les raretés dans `src/data/rarities.ts`.

---

## Sauvegarde locale — à lire

La progression est stockée **dans ce navigateur, sur cet ordinateur** (IndexedDB, avec repli localStorage).
Elle survit à la fermeture du navigateur et au redémarrage du PC, mais :

- elle **n'est pas synchronisée entre appareils** ;
- vider les données du site ou changer de navigateur la supprime ;
- utilisez **Paramètres → Exporter (JSON)** pour archiver ou transférer la collection.

---

## Le Paddock — multijoueur pair-à-pair

Le Paddock est un salon social temps réel. Le premier joueur qui l'ouvre devient **hôte** ; les suivants le
rejoignent via le cloud public de signalisation **PeerJS**. L'hôte relaie les messages, les profils, la présence et
le flux d'activité. Aucun serveur de jeu ni compte n'est nécessaire.

- **Les bots restent présents.** Huit bots ont leur propre rythme, leurs absences et leurs réponses parfois
  décalées. Ils sont toujours marqués **BOT** : ils ne se font pas passer pour de vrais joueurs.
- **Le salon reste ouvert quand vous naviguez.** Une fois le Paddock activé, la connexion survit aux changements de
  page. Si le réseau, le cloud PeerJS ou l'hôte tombe, le jeu bascule en **salon local** avec les bots.
- **Les collections ne sont pas synchronisées.** Le salon partage le nom, la vitrine, les chiffres de collection et
  la carte fétiche. Boosters, ventes, enchères et échanges restent calculés et sauvegardés sur votre appareil.

## Limites assumées

- **Le direct est éphémère et best-effort.** Il n'y a pas de compte persistant, de chat historique ni de reprise
  après fermeture de l'hôte. Le cloud PeerJS public ne garantit pas une disponibilité permanente, et certains NAT
  stricts peuvent empêcher la connexion ; le mode local avec bots reste disponible.
- **Les autres collectionneurs du marché et des échanges sont simulés localement.** Le Paddock est un salon
  social séparé : il ne transforme pas le marché ou les échanges en transactions réelles entre personnes.
- **Pas d'argent réel.** Les crédits F1C et les cartes n'ont aucune valeur monétaire.
- Les visuels sont des **photographies Wikimedia Commons sous licence** (CC BY / CC BY-SA), créditées avec
  auteur, licence et source sur la page **Crédits photos**, ou des illustrations originales. Les cartes sans
  photo exacte utilisent une photo d'illustration signalée sur la fiche. Les logos d'écuries disponibles sont
  téléchargés depuis Wikipédia / Wikimedia Commons et utilisés uniquement pour identifier les constructeurs ; les
  écuries sans fichier exploitable reçoivent un wordmark typographique. Aucun sponsor n'est reproduit graphiquement.
- Les données historiques sont compilées depuis des archives publiques et peuvent contenir des arrondis sur
  les périodes anciennes (voir `docs/DATA.md`).

---

## Déploiement

GitHub Pages gratuit via GitHub Actions : voir [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

```bash
bun run build   # dist/ prêt à publier (base relative, HashRouter)
```

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — état, services, formules, simulation, performance
- [`docs/DATA.md`](docs/DATA.md) — contenu historique, règles éditoriales, sources et corrections
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — GitHub, GitHub Pages, domaine personnalisé

---

Projet de fan **non officiel**, sans affiliation avec la FIA, la Formula One Group ou les écuries citées.
Formule 1 et les noms d'écuries appartiennent à leurs propriétaires respectifs.
