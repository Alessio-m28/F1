# F1 LEGENDS — Audit & refonte du système d'animation

État : refonte livrée sur la branche `freebuff/c444d7c076349001e8de6544` (commit de la refonte).
Périmètre : tout le site React/Vite existant, sans changement de framework ni de logique de jeu.

---

## 1. Méthode d'inventaire

L'inventaire a été établi **avant** toute modification, à partir de :

- `grep` de tous les `@keyframes`, `animation:`, `animation-name`, `transition` de `src/index.css` ;
- comptage des usages de `motion.*` / `AnimatePresence` / `whileHover` / `layoutId` par fichier ;
- lecture intégrale des fichiers porteurs d'animation : `index.css`, `motion.tsx`, `ui.tsx`,
  `Layout.tsx`, `CardVisual.tsx`, `Cinematic.tsx`, `PackOpening.tsx`, `PackArt.tsx` ;
- lecture des pages pour repérer les animations CSS cachées (`.stagger-in`, `.card-sheen`,
  `.animate-float`, `.auction-ending`, `.bid-flash`, `animate-screen-shake`).

Répartition initiale des usages framer : `PackOpening` 86, `Layout` 38, `Cinematic` 19,
`ui` 14, `MarketPage` 5, `CardVisual` 5, `PackArt` 4, `CollectionPage` 3, `HomePage` 1,
**0 sur 12 autres pages** (elles reposaient uniquement sur des classes CSS).

---

## 2. Système d'animation centralisé (nouveau)

`src/components/motion.tsx` a été reconstruit comme une bibliothèque de motion design :

| Export | Rôle |
| --- | --- |
| `DUR` | 5 durées : instant 120 ms, fast 200, base 320, slow 460, cinematic 720 |
| `EASE` | `out` (settle), `race` (longue décélération), `in` (sortie), `inOut` (caméra), `snap` (léger dépassement 2–4 %) |
| `SPRING` | `snap` (UI), `soft` (surfaces), `heavy` (cérémonie), `gentle` (flottement) |
| `DIST` | distances hiérarchiques 6 / 12 / 18 / 32 / 56 px |
| `T()` | transition typée durée + courbe + délai |
| `routeVariants(section)` | mouvement caméra par section, avec **entrée ET sortie** |
| `PageTransition` | enveloppe de page (réduite à un fondu si mouvement réduit) |
| `Reveal`, `StaggerGroup`, `StaggerItem` | apparitions au scroll / cascades plafonnables |
| `usePointerParallax` | parallaxe pointeur avec ressorts, ignorée au tactile |
| `useStill` / `useMotionSafe` | préférences système **et** préférences du jeu |
| `AnimatedNumber` | compteur expo-out (remplace l'ancienne courbe cubique) |

Côté CSS, les mêmes valeurs existent en variables (`--dur-*`, `--ease-*`) pour que les
transitions CSS et framer parlent la même langue.

Règles communes appliquées partout : **entrées en décélération, sorties en accélération,
aucun mouvement linéaire hors boucles décoratives, réponse < 100 ms à toute action,
toutes les animations décoratives coupées par `prefers-reduced-motion` et par le réglage
« mouvement réduit » du jeu.**

---

## 3. Inventaire et traitement

### 3.1 Fond, navigation et chrome

| Animation existante | Emplacement | Rôle / déclencheur | Problème | Nouveau traitement |
| --- | --- | --- | --- | --- |
| `ambient-drift` 22 s | `.app-bg::before` | dérive du halo de fond | boucle permanente coûteuse, déjà coupée sur mobile | conservée, coupée en mouvement réduit (inchangé) |
| Barre de progression de route | `Layout` | fine barre rouge en haut | apparition/ disparition sans sortie | conservée, easing aligné sur `EASE.race` |
| Wipe diagonal `route-wipe` | `Layout` | balayage de couleur à chaque route | joli mais la page arrivait **sans sortie** | conservé + **sortie de page animée** (`AnimatePresence mode="wait"`) |
| `sector-*` HUD | `Layout` | petit indicateur de section | ok | conservé |
| Transitions de page | `Layout` | 7 variantes d'entrée, aucune sortie | la page précédente disparaissait brutalement | **remplacé** : `routeVariants()` avec exit accéléré, perspective sur les enchères |
| `layoutId` sidebar / onglet mobile | `Layout` | pastille active | correct | conservé, ressort `SPRING.snap` |
| Feuille « Plus » mobile | `Layout` | menu bas | glissait sans profondeur, items instantanés | **refait** : `sheet-depth`, `rotateX` + échelle, items en cascade 28 ms, `menu-item` press |
| Logo / hover | `Layout` | survol | simple opacité | conservé (léger) |

### 3.2 Cartes

| Animation existante | Emplacement | Problème | Nouveau traitement |
| --- | --- | --- | --- |
| Tilt 3D + parallaxe artwork | `CardVisual` | une seule couche bougeait, sensation plate | tilt conservé, **profondeur ajoutée** : texte décalé de 2–3 px en sens inverse, `--holo-turn` piloté par le pointeur |
| Holo conique auto-rotative | `.card-holo` | tournait seule, ne réagissait pas à la carte | **refait** : second champ conique verrouillé au pointeur (`calc(210deg + var(--holo-turn))`), respiration lente, deux champs croisés |
| Sheen au survol | `.card-sheen` | balayage unique identique pour toutes | conservé + **nouvelle nappe spéculaire** `.card-shine` qui suit `--mx/--my` |
| Aura de rareté | absente | les hautes raretés n'avaient pas de halo physique | **nouveau** `.card-aura` (halo coloré, s'ouvre au survol) |
| Feedback de clic | `whileTap` global | pas de matière | **nouveau** éclat radial local à l'appui (`.card-visual` burst), press mobile |
| Sélection | ring statique | aucun signal | **nouveau** `card-selected` : double liseré + pulsation lumineuse |
| Apparition en grille | `.stagger-in` CSS | 12 premiers enfants puis rien | conservé, complété par `Reveal`/`StaggerGroup` sur les pages reconstruites |
| Sparks / flash / rays / cracks | CSS | ok, très coûteux | conservés, toujours sous budget d'effets (survol/feature uniquement) |

Supprimé : rien de fonctionnel ; les effets redondants (double sheen statique) sont devenus
des couches complémentaires plutôt que des doublons.

### 3.3 Boutons, modales, notifications

| Animation existante | Problème | Nouveau traitement |
| --- | --- | --- |
| `btnClass` : translate + brightness + `btn-shine` | survol purement colorimétrique, pas d'état pressé cohérent | **refait** : `.pressable`, lumière qui suit le curseur (`--pointer-x/y`), `loading` avec spinner intégré, `aria-busy` |
| `Modal` : fade + spring | arrivée plate, pas de profondeur | **refait** : `rotateX` 5° → 0, échelle 0.97 → 1, backdrop flou animé, sortie accélérée |
| `Toast` : slide + barre de vie | sortie latérale simple, pas de matière | **refait** : entrée depuis la droite avec flou → net, rail coloré, profondeur, sortie 180 ms |
| `Segmented` (`layoutId`) | correct | conservé |
| `ProgressBar` | largeur animée | conservé (courbe alignée) |
| `Switch` | cubic-bezier rebond | conservé, cohérent avec `EASE.snap` |

### 3.4 Boosters

Séquence existante conservée et non dégradée : apparition du booster, flottement 4 s,
aura conique, étincelles, déchirure interactive (pointeur + clavier), fente lumineuse,
distribution des 5 cartes, révélation par rareté, panneau de stats légendaire+,
confettis mythique+, rayons, sons.

Ajouts de cette passe : transition de swipe entre cartes (sortie gauche / entrée droite,
`popLayout` pour éviter tout saut de mise en page), `PackArt` mémoïsé, foil en pause hors
survol/cérémonie. Aucune animation de booster n'a été supprimée.

### 3.5 Récompenses (marché, enchères, échanges)

`Cinematic.tsx` (cérémonie partagée) :
- **ajout** d'un vignettage `moment-vignette` et de rayons `moment-rays` teintés par le ton ;
- cartes : **bascule 3D** (`rotateY` −88° pour une carte seule, ±52° pour un échange) avec
  ressort `heavy`, halo de rareté qui s'ouvre ;
- valeur : pastille qui arrive en ressort serré ;
- particules plafonnées, tout coupé en mouvement réduit ;
- fermeture toujours possible (clic, Échap, Entrée, Espace) et minuterie inchangée.

### 3.6 Marché / Enchères / Échanges

- **Marché** : cascade plafonnée des annonces (18 ms, max 220 ms), reflow `layout`,
  flash de prix, badge « Affaire » en ressort, **beat de portefeuille** à l'achat
  (`−prix` qui s'échappe + compteur `AnimatedNumber`), compteur de résultats en fondu.
- **Enchères** : entrée/sortie `AnimatePresence` des lots, montant de mise animé
  directionnel + `bid-flash`, tension liée au **temps réel restant**, barre des 60 dernières
  secondes, pastille « Remportée » uniquement sur une enchère réellement gagnée.
- **Échanges** : cascade des lignes, étapes 1→2 directionnelles, coches en ressort,
  **séquence de transfert** (~820 ms) où les cartes glissent d'une colonne à l'autre avec
  tampon « Échange conclu », skippable, réduite à 120 ms en mouvement réduit.

### 3.7 Collection, accueil, stats

- **Accueil** : tuiles de stats en cascade, lignes d'activité révélées, raccourcis pressables.
- **Collection** : grille re-keyée à chaque filtre/tri/recherche (fondu + lift 8 px puis
  cascade existante), filtres avec press, favoris en ressort, `.defer-card` conservé.
- **Stats** : KPI et listes en cascade CSS (`.stagger-in`), flèches directionnelles.

### 3.8 Catalogue, Panthéon, fiche carte, memes

- **Catalogue** : changement de rareté traité comme un objet unique (`AnimatePresence`),
  cascade plafonnée à 18 cartes, compteur animé, chips en ressort coloré.
- **Panthéon** : mise en scène du chef-d'œuvre (cadre, bloom, carte en ressort lourd,
  textes en cascade), sections filtrées avec `layout="position"`, rangées révélées au scroll.
- **Fiche carte** : la carte « sort » de la grille (échelle + `rotateX`), bloom de rareté,
  panneau d'infos qui monte, stats de prix en cascade, annulations avec effondrement de hauteur.
- **Memes** : héros scénarisé, grille en cascade plafonnée, reflow `popLayout`.

### 3.9 Chargement

- **Boot** : cinq feux de départ F1 (boucle 1.6 s, décalage 160 ms) + barre indéterminée
  (aucun pourcentage fictif).
- **Chargement de route** : squelette de grille de cartes (10 tuiles `skel` en fondu
  dégressif) + barre indéterminée, au lieu d'un spinner seul.
- `prefers-reduced-motion` : balayages remplacés par un état statique.

### 3.10 Non modifié volontairement

- **Paddock** : panneau P2P temps réel ; une cascade globale a été jugée risquée sans
  test multi-pairs, laissée telle quelle.
- Sons du booster, timers, logique de jeu, sauvegarde : inchangés.

---

## 4. Décisions techniques

- **Pas de GSAP / Three.js / WebGL ajoutés.** Le projet tourne déjà sur framer-motion 11 +
  Tailwind 4 ; les effets demandés (profondeur, holo, particules, parallaxe) sont obtenus
  avec des gradients coniques, `color-mix`, `transform-style: preserve-3d` et des ressorts,
  sans alourdir le bundle ni risquer des contextes WebGL sur mobile.
- **Budget d'effets conservé** : les animations de matière ne tournent que sur la carte
  survolée ou « feature », les longues listes restent en `content-visibility: auto`.
- **Aucune animation sur `box-shadow`, `filter` ou `blur` dans les longues listes** ; les
  cascades sont plafonnées.

---

## 5. Vérifications réellement effectuées

| Vérification | Résultat |
| --- | --- |
| `npm run typecheck` | ✅ 0 erreur |
| `npm run build` | ✅ build production OK |
| Navigation réelle sur 11 routes (collection, packs, marché, enchères, échanges, amis, paddock, stats, panthéon, catalogue, réglages) | ✅ chaque page rend son titre, opacité finale 1, aucune erreur console/page |
| Débordement horizontal | ✅ corrigé sur Réglages (`min-w-0` sur la colonne) ; 350 px utiles pour 360 px de viewport |
| Ouverture de booster complète (déchirure clavier, révélation, retournement) | ✅ carte « Mike Spence » affichée, `card-shine` actif à 0.78 |
| Parallaxe carte au pointeur (catalogue) | ✅ `--mx` 30 %, `--holo-turn` 11°, matrice 3D appliquée |
| Captures | booster en révélation + collection |

---

## 6. Ce qui reste à vérifier / à améliorer

- **Aucune mesure FPS instrumentée** après refonte : la fluidité est vérifiée
  fonctionnellement, pas au profileur (le dernier profil datait de la passe « freezes »).
- **Pas de test sur téléphone physique, Safari ou Firefox** — seulement Chromium.
- Les animations d'achat/vente du marché et la séquence de transfert d'échange n'ont pas
  été exercées avec une sauvegarde peuplée dans le navigateur de test ; elles compilent et
  suivent le même chemin de code que les autres modales.
- **Paddock** : animations inchangées.
- Les états tactiles (press, swipe, appui long) sont écrits mais non testés au doigt.
- Les captures d'écran n'ont pas été relues image par image (une seule passe visuelle).

---

## 7. Mise à jour — cérémonie d'ouverture (itération 2)

Ajouts sur cette passe, tous dans `src/components/PackOpening.tsx` :

- **Bouton « Tout révéler »** : sous la carte face cachée (« Retourner la carte ») et
  à la place de « Résumé » une fois la carte retournée. Va direct au résumé, coupe les
  timers de sons en cours et joue un `pop` + vibration courte.
- **Arrivée du booster** : entrée plus ample (y 58 px, échelle 0.86, rotation −3.5°),
  double onde de choc et colonne de lumière teintée par l'emballage.
- **Retournement** : le dos fait désormais un vrai demi-tour (`rotateY 96°`, sortie
  190 ms), la face arrive avec `rotateY ±96°` / `rotateX −78°` selon la variation,
  et libère un éclat radial + une onde colorée au moment où elle se pose.
- **Tirages légendaires, mythiques et iconiques** : `BigPullCelebration` — flash blanc,
  triple onde de choc et 30 particules projetées depuis la carte ; la rareté est déjà
  clamée en grand sous la carte, le halo ne la recouvre donc pas. Le tout s'efface en
  ~1,9 s, accompagné d'une secousse caméra de 520 ms déclenchée 190 ms après le tap
  (au moment où la face arrive).
- Tout est coupé par `prefers-reduced-motion` et par les préférences du jeu
  (`particles`, `flash`, `motion`) ; le texte reste seul si les effets sont désactivés.

Vérifié en navigateur : bouton visible, retournement d'une carte (« Nicholas Latifi »),
puis « Tout révéler » → résumé avec **5 cartes**. La célébration légendaire+ n'a **pas**
pu être déclenchée à la demande (tirage aléatoire) : elle est compilée et branchée sur
`isBigPull(active)`, mais non observée à l'écran.

---

## 8. Correctif — écran noir au scroll de la collection

**Cause identifiée** (deux mécanismes cumulés, tous deux dans `src/index.css`) :

1. `content-visibility: auto` sur `.defer-card` / `.defer-render` avec
   `contain-intrinsic-size: auto 300px` (340 px pour les boosters). Le navigateur
   saute le rendu des cartes hors écran et les remplace par un bloc de **300 px de
   haut**, alors qu'une carte en grille mesure **197 à 278 px** selon la largeur.
   À l'entrée dans le viewport, la vraie hauteur remplaçait le bloc : la page
   sautait et les zones non encore peintes apparaissaient noires pendant le scroll.
2. `animation-timeline: view()` sur les enfants `.stagger-in` au-delà du 12e :
   ces cartes restaient à `opacity: 0` tant que leur plage d'entrée n'était pas
   atteinte. Un scroll rapide traversait donc des rangées entièrement noires.

**Correctif** : suppression des deux mécanismes (`content-visibility: visible`,
plus aucune animation pilotée par le scroll). Vérifié : hauteur du document
constante sur 6 défilements successifs du catalogue (8 052 px à chaque mesure,
60 cartes) et `content-visibility` calculé à `visible` sur les cartes.

---

## 9. Nouvelle direction artistique — cartes et boosters

- **Cartes « Livery »** : fini le cerclage chrome arc-en-ciel. La carte est une
  plaque carbone mate, avec un rail de livrée coloré en haut, une pastille de
  rareté pleine (texte sombre), le nom en display serré, un slash de couleur
  derrière le nom, une fiche technique à filets (libellés abrégés sur petits
  formats : TIT., VIC., POD.) et une plaque de valeur. Le foil, l'aura et la
  parallaxe sont conservés.
- **Boosters « Team Issue »** : l'emballage papier crème devient une pochette
  noire mate : rail et liseré de livrée, nom en affiche blanche, mentions
  techniques en monospace, sceau cerclé lumineux, bande de spécification avec le
  nombre de cartes, code-barres. La bande de déchirure, le foil et l'inclinaison
  3D restent inchangés.

Vérifié à l'écran en 390 px : cartes du catalogue et boosters Classique/ULTRA.
