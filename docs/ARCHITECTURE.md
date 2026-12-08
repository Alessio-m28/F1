# Architecture

## Vue d'ensemble

```
main.tsx → App.tsx (HashRouter + Providers)
              │
              └─ Boot (PaddockProvider + Layout) ─ gameStore.init() / tick 15 s
                    │                              │
                    │                              └─ PaddockRoom (hôte) ◄─ PeerJS
                    ├─ pages/*          lecture via useGame()
                    └─ components/*     présentation + actions utilisateur
```

Aucun backend de jeu. L'état complet de la collection vit dans un singleton observable
(`src/services/game.ts`) exposé à React via `useSyncExternalStore`. Le Paddock ajoute uniquement un salon
pair-à-pair éphémère : l'hôte relaie les snapshots, les autres clients restent maîtres de leur sauvegarde.

## Flux de données

```
 données historiques (src/data/*.ts)
        │  catalog.ts génère
        ▼
   CATALOG (1 150 CardDef)        packs.ts (probabilités)
        │                               │
        └──────── drawPack() ◄──────────┘
                    │
                    ▼
   GameState (collection, listings, auctions, trades, marketTrades)
                    │
        ┌───────────┼─────────────┐
        ▼           ▼             ▼
   IndexedDB    UI (store)    simulation locale (world.ts)
```

### Modèle persisté (`src/services/gameTypes.ts`)

| Champ | Rôle |
| --- | --- |
| `credits` | portefeuille F1C |
| `packs.available` / `packs.lastTick` | réserve et ancre temporelle du timer |
| `collection` | exemplaires (`uid`, `cardId`, `favorite`, `acquiredAt`, `source`), doublons inclus |
| `listings` | annonces joueur et collectionneurs |
| `auctions` | lots, offres, gagnant, prix final |
| `trades` | propositions entrantes/sortantes et historique |
| `marketTrades` | registre de transactions alimentant les prix et graphiques |
| `collectors` | inventaires des collectionneurs simulés |
| `activity`, `stats`, `openedPacks` | flux d'activité, compteurs et historique d'ouverture |

## Services

| Fichier | Responsabilité |
| --- | --- |
| `services/game.ts` | store, actions joueur, validation, persistance, import/export |
| `services/world.ts` | churn du marché, offres NPC, enchères NPC, règlement, évaluation des échanges |
| `services/economy.ts` | valorisation, commissions, fenêtres de prix, classements |
| `services/paddock.ts` | contrats du salon, profils publics, presets et dialogue des bots |
| `services/paddockRoom.ts` | moteur hôte autoritaire : présence, chat, activité, ticks et réactions des bots |
| `services/paddockBus.ts` | bus local pour publier une activité depuis n'importe quelle page |
| `hooks/usePaddock.ts` | cycle PeerJS hôte/invité, fallback local, heartbeat et messages |
| `hooks/paddockContext.tsx` | activation paresseuse et maintien du salon pendant la navigation |
| `services/packs.ts` | tirage pondéré, garanties, accrual du timer |
| `services/storage.ts` | IndexedDB (jeu) + localStorage (préférences) |
| `services/collection.ts` | doublons, complétion, objectifs |
| `data/catalog.ts` | génération déterministe des cartes à partir des datasets |

## Formules

### Valeur d'une carte

```
intrinsic = baseValue × supply × demand
supply    = clamp(1.12 − 0.025 × annonces, 0.78, 1.12)
demand    = 1 + min(0.55, 0.055 × transactions 14 j)
price     = 0.62 × intrinsic + 0.38 × moyenne(6 dernières transactions)   (si historique)
price     = clamp(price, 0.6 × floor, 9 × floor), arrondi à 5 F1C
```

`baseValue` est calculée à la génération : `floor(rareté) × (0.9 + prestige/1250) × multiplicateur d'édition`.
Le prestige vient **des données réelles** (titres, victoires, podiums, poles, longévité d'un circuit, etc.).

### Commission

5 % prélevés sur le vendeur (`SALE_FEE_RATE`), y compris pour les enchères.

### Timer des boosters

```
gained = floor((now − lastTick) / 300000)
available = min(20, available + gained)
```

- pool plein → l'ancre est recalée sur `now`, donc rien ne s'accumule au-delà de 20 ;
- horloge qui recule → `lastTick = now` (anti-abus, changement d'heure/fuseau) ;
- consommation d'un booster plein → le timer repart de `now`.

### Enchères

- offre minimale : meilleure offre + 5 F1C, ou prix de départ ;
- le montant d'une offre joueur est **immédiatement débité** ; une nouvelle offre ne débite que le delta ;
- offre perdante → remboursée intégralement à la clôture ;
- achat immédiat → débit du complément puis attribution instantanée ;
- lot joueur sans offre → carte restituée ; lot joueur vendu → net de commission crédité.

### Échanges

La valeur des cartes échangées est estimée par `economy.priceOf`. Pour une proposition sortante,
le collectionneur accepte si `valeur offerte ≥ 1.03 × valeur demandée`, sinon il refuse avec un motif.
Les transferts sont atomiques et revalidés au moment de l'application (`applyTrade`).

## Anti-double-transaction

`committedCardUids(state)` renvoie tous les exemplaires engagés dans :

- une annonce active,
- une enchère non réglée,
- une proposition d'échange au statut `proposed`.

Ces cartes ne peuvent être ni revendues, ni renchériées, ni reproposées. La vente, l'enchère et l'échange
revalident chacun l'appartenance et l'état avant toute mutation.

## Simulation locale

Toutes les 45 secondes maximum (throttle `lastMarketTick`), `advanceWorld` :

1. attribue les boosters accumulés et expire les propositions ;
2. répond aux propositions sortantes arrivées à échéance ;
3. règle les enchères terminées ;
4. fait tourner le marché : ventes entre collectionneurs, retrait des annonces expirées, réassort ;
5. ajoute des offres NPC sur les lots et crée de nouveaux lots ;
6. génère une proposition d'échange entrante (max 2 actives).

La simulation utilise un PRNG déterministe (`mulberry32` semé par tick) : les résultats sont reproductibles et
aucun appel réseau n'est effectué pour le marché ou les échanges.

## Paddock pair-à-pair

```
PaddockPage ──activate()──► usePaddock(on)
                                 │
                    ┌────────────┴────────────┐
                    ▼                         ▼
             PeerJS host                 PeerJS guest
                    │                         │
             PaddockRoom ◄──── snapshots ────┘
             (bots + ticks)
                    │
             broadcast JSON ──► tous les invités
```

- **Hôte autoritaire.** Le premier client réclame un identifiant public fixe. S'il est déjà pris, il tente de
  rejoindre l'hôte existant. Le serveur de signalisation PeerJS ne voit que la négociation WebRTC.
- **Snapshot complet.** Chaque changement (message, présence, profil, activité, début/fin de frappe d'un bot)
  incrémente une révision et diffuse `{players, messages, events}`. Les messages et événements sont plafonnés
  côté hôte ; les invités ne peuvent ni forger un identifiant ni envoyer un texte arbitraire.
- **Bots côté hôte.** `createBotRuntimes` crée huit profils déterministes ; `tick` gère les départs/retours,
  les délais de frappe, les réponses non garanties, les réactions aux tirages et le flux d'activité. Les bots sont
  explicitement `kind: 'bot'` et l'UI les marque **BOT**.
- **Activité locale.** `paddockContext` observe les nouvelles `ActivityEvent` du store, filtre les actions joueur
  et publie tirages, ventes, enchères et échanges dans le salon. Aucun inventaire n'est envoyé.
- **Dégradation.** Si le cloud PeerJS, l'hôte ou la connexion WebRTC échoue, le hook crée un `PaddockRoom` local
  avec les mêmes bots. Le bouton « Réessayer » relance une tentative d'hébergement.
- **Portée honnête.** Le Paddock partage chat, présence, profils et activité ; il ne synchronise ni les collections,
  ni les échanges de cartes, ni les prix. Les partenaires du marché restent simulés localement.
- **Coût réseau.** PeerJS est chargé en import dynamique au premier passage dans le Paddock. Une fois activé, le
  provider reste monté pour ne pas déconnecter les invités quand l'hôte change de page.

## Performance

- catalogue construit une seule fois au chargement (`CATALOG`, `CARD_BY_ID`) ;
- index `tradesByCard` pour un pricing O(1) par carte ;
- `useMemo` sur les agrégats lourds (complétion, marchés, valeur de collection) ;
- pagination « Afficher plus » sur les listes longues (album, marché) ;
- images = SVG inline, aucun asset lourd ;
- sauvegarde debouncée (250 ms) et flush à la fermeture de l'onglet ;
- `marketTrades` plafonné à 5 000 entrées, activité à 60, historique d'ouverture à 40 ;
- Paddock : 70 messages et 32 événements conservés côté hôte, sept invités maximum, bots plafonnés par des délais
  de frappe et un intervalle global entre deux prises de parole.

## Réglages

| Fichier | Ce qu'on peut y changer |
| --- | --- |
| `src/data/rarities.ts` | couleurs, planchers, multiplicateurs, éditions |
| `src/data/packs.ts` | séries, nombre de cartes, probabilités, garanties |
| `src/data/catalog.ts` | seuils de rareté, génération des variantes, valeurs |
| `src/services/economy.ts` | commission, bornes de prix, fenêtres, formules |
| `src/services/world.ts` | cibles de marché, inventaires, cadence de simulation |

Après modification des probabilités, `validatePackOdds()` vérifie que chaque série totalise 100 %.
