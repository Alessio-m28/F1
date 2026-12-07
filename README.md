# F1 LEGENDS — The Ultimate Card Collection

Un jeu de cartes à collectionner consacré à toute l'histoire de la Formule 1 (1950 → 2025) :
boosters, marché, enchères, échanges, statistiques de prix et collection personnelle.
Interface sombre premium, cartes à collectionner, photos Wikimedia Commons et illustrations originales.

**Stack** : React 18 · TypeScript · Vite 6 · Tailwind CSS 4 · Framer Motion · Recharts · IndexedDB

---

## Démarrage rapide

```bash
bun install        # ou npm install
bun run dev        # http://127.0.0.1:5173
bun run build      # typecheck + build de production dans dist/
bun run preview    # sert le build local
```

Aucun compte, aucune clé API, aucun serveur : le jeu fonctionne entièrement dans le navigateur.

---

## Ce qui est réellement jouable

| Domaine | Fonctionnalités |
| --- | --- |
| **Tableau de bord** | portefeuille, valeur estimée de la collection, timer de boosters, dernières cartes, activité du marché, objectifs |
| **Boosters** | 7 séries (Classique, Légendes, Constructeurs, Circuits, Champions, Meme, Limité), probabilités configurables et affichées, animation d'ouverture en 4 phases avec effets par rareté |
| **Collection** | recherche, filtres rareté/catégorie/écurie, tri, favoris, doublons, album avec silhouettes manquantes, progression et objectifs |
| **Marché** | annonces, achat, vente, annulation, commission 5 %, filtres et tris, prix issus de l'offre et de la demande |
| **Enchères** | lots, offres minimales croissantes, achat immédiat, comptes à rebours, règlement automatique, remboursement des offres perdantes |
| **Échanges** | propositions entrantes/sortantes, sélection multi-cartes + crédits, confirmation en deux étapes, verrouillage anti-double-transaction |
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
  pages/         # 11 pages (dashboard, packs, collection, marché, enchères…)
  data/          # datasets historiques + raretés + probabilités + catalogue
  services/      # état, économie, marché simulé, enchères, échanges, persistance
  hooks/         # store React, timer, préférences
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

## Limites assumées (sans serveur)

- **Pas de comptes ni de multijoueur en ligne.** Les autres collectionneurs, leurs stocks, leurs annonces,
  leurs offres et leurs réponses aux échanges sont **simulés localement** par le moteur du jeu. L'interface
  l'indique clairement.
- **Ce ne sont pas de vraies transactions entre personnes** et il n'y a pas d'argent réel.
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
