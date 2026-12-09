import { CARD_BY_ID } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { EditionKey, RarityKey } from '../data/types';
import type { GameState } from './gameTypes';

/**
 * Achievements are pure predicates over the saved state: nothing is unlocked
 * by a timer or a fake event, only by what the player actually owns or did.
 * Progress is always recomputed from the save, so an imported backup gets its
 * achievements back with it.
 */

export type AchievementCategory =
  | 'collection'
  | 'boosters'
  | 'market'
  | 'auctions'
  | 'trading'
  | 'social'
  | 'wallet'
  | 'explorer';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  target: number;
  /** Raw counter; the UI caps it at `target`. */
  value: (ctx: AchievementContext, state: GameState) => number;
}

export interface AchievementContext {
  copies: number;
  unique: number;
  duplicates: number;
  favorites: number;
  drivers: number;
  teams: number;
  circuits: number;
  liveries: number;
  principals: number;
  memes: number;
  rarity: Record<RarityKey, number>;
  editions: Record<EditionKey, number>;
  decades: number;
  /** Copies per decade, keyed by the decade start (1980, 1990…). */
  decadeCounts: Record<number, number>;
  /** Copies per search tag: driver name, team, country code, edition tag… */
  tags: Record<string, number>;
  collectionValue: number;
  iconicDrivers: number;
  mythicTeams: number;
  legendaryCircuits: number;
  realFriends: number;
  watched: number;
  activity: number;
  giftClaims: number;
  listings: number;
  activeAuctions: number;
  activeTrades: number;
  classicPacks: number;
  ultraPacks: number;
  bestPullValue: number;
}

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  collection: 'Collection',
  boosters: 'Boosters',
  market: 'Marché',
  auctions: 'Enchères',
  trading: 'Échanges',
  social: 'Social',
  wallet: 'Portefeuille',
  explorer: 'Exploration',
};

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  'collection',
  'boosters',
  'market',
  'auctions',
  'trading',
  'social',
  'wallet',
  'explorer',
];

const EMPTY_RARITY: Record<RarityKey, number> = {
  common: 0,
  uncommon: 0,
  rare: 0,
  epic: 0,
  legendary: 0,
  mythic: 0,
  iconic: 0,
};

const EMPTY_EDITIONS: Record<EditionKey, number> = {
  standard: 0,
  'first-edition': 0,
  'world-champion': 0,
  'race-winner': 0,
  'hall-of-fame': 0,
  anniversary: 0,
  limited: 0,
  'historical-moment': 0,
};

const DAY = 86_400_000;

function derive(state: GameState): AchievementContext {
  const rarity = { ...EMPTY_RARITY };
  const editions = { ...EMPTY_EDITIONS };
  const drivers = new Set<string>();
  const teams = new Set<string>();
  const circuits = new Set<string>();
  const liveries = new Set<string>();
  const principals = new Set<string>();
  const memes = new Set<string>();
  const decades = new Set<number>();
  const decadeCounts: Record<number, number> = {};
  const tags: Record<string, number> = {};
  let favorites = 0;
  let collectionValue = 0;
  let iconicDrivers = 0;
  let mythicTeams = 0;
  let legendaryCircuits = 0;

  for (const owned of state.collection) {
    const card = CARD_BY_ID.get(owned.cardId);
    if (!card) continue;
    rarity[card.rarity] += 1;
    editions[card.edition] += 1;
    collectionValue += card.baseValue;
    if (owned.favorite) favorites += 1;
    if (card.category === 'driver') {
      drivers.add(card.refId);
      if (card.rarity === 'iconic') iconicDrivers += 1;
    } else if (card.category === 'team') {
      teams.add(card.refId);
      if (card.rarity === 'mythic') mythicTeams += 1;
    } else if (card.category === 'circuit') {
      circuits.add(card.refId);
      if (RARITIES[card.rarity].order >= RARITIES.legendary.order) legendaryCircuits += 1;
    } else if (card.category === 'livery') {
      liveries.add(card.refId);
    } else if (card.category === 'principal') {
      principals.add(card.refId);
    } else if (card.category === 'meme') {
      memes.add(card.refId);
    }
    for (const tag of card.tags) tags[tag] = (tags[tag] ?? 0) + 1;
    const year = card.year ?? card.firstYear;
    if (year) {
      const decade = Math.floor(year / 10) * 10;
      decades.add(decade);
      decadeCounts[decade] = (decadeCounts[decade] ?? 0) + 1;
    }
  }

  const unique = new Set(state.collection.map((c) => c.cardId)).size;
  const bestPull = state.stats.bestPullId ? CARD_BY_ID.get(state.stats.bestPullId) : undefined;

  return {
    copies: state.collection.length,
    unique,
    duplicates: state.collection.length - unique,
    favorites,
    drivers: drivers.size,
    teams: teams.size,
    circuits: circuits.size,
    liveries: liveries.size,
    principals: principals.size,
    memes: memes.size,
    rarity,
    editions,
    decades: decades.size,
    decadeCounts,
    tags,
    collectionValue,
    iconicDrivers,
    mythicTeams,
    legendaryCircuits,
    realFriends: state.friends.filter((f) => Boolean(f.code)).length,
    watched: state.watchedCards.length,
    activity: state.activity.length,
    giftClaims: state.claimedGiftIds.length,
    listings: state.listings.filter((l) => l.origin === 'player').length,
    activeAuctions: state.auctions.filter((a) => a.origin === 'player' && !a.settled).length,
    activeTrades: state.trades.filter((t) => t.status === 'proposed').length,
    classicPacks: state.stats.classicPacks,
    ultraPacks: state.stats.ultraPacks,
    bestPullValue: bestPull?.baseValue ?? 0,
  };
}

/** Derived counts are cached per state object: the store replaces it on change. */
const derivedCache = new WeakMap<GameState, AchievementContext>();

export function achievementContext(state: GameState): AchievementContext {
  const cached = derivedCache.get(state);
  if (cached) return cached;
  const next = derive(state);
  derivedCache.set(state, next);
  return next;
}

const D = (
  id: string,
  category: AchievementCategory,
  target: number,
  title: string,
  description: string,
  value: AchievementDef['value'],
): AchievementDef => ({ id, category, target, title, description, value });

const bestPullAtLeast = (state: GameState, rarity: RarityKey): number =>
  state.stats.bestPullRarity && RARITIES[state.stats.bestPullRarity].order >= RARITIES[rarity].order ? 1 : 0;

const openedFirstDay = (state: GameState): number => {
  if (!state.openedPacks.length) return 0;
  const created = new Date(state.createdAt).toDateString();
  return state.openedPacks.some((open) => new Date(open.at).toDateString() === created) ? 1 : 0;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  /* ------------------------------------------------------- collection */
  D('cards-1', 'collection', 1, "Coup d'envoi", 'Première carte ajoutée à la collection.', (c) => c.unique),
  D('cards-5', 'collection', 5, 'Premier relais', '5 cartes différentes au garage.', (c) => c.unique),
  D('cards-10', 'collection', 10, 'La grille se remplit', '10 cartes différentes en collection.', (c) => c.unique),
  D('cards-25', 'collection', 25, 'Fin du premier tour', '25 cartes différentes rassemblées.', (c) => c.unique),
  D('cards-50', 'collection', 50, 'Mi-course', '50 cartes différentes dans le garage.', (c) => c.unique),
  D('cards-100', 'collection', 100, 'Le peloton des collectionneurs', '100 cartes différentes possédées.', (c) => c.unique),
  D('cards-150', 'collection', 150, 'Dans les points', '150 cartes différentes en collection.', (c) => c.unique),
  D('cards-200', 'collection', 200, 'Podium de collection', '200 cartes différentes possédées.', (c) => c.unique),
  D('cards-300', 'collection', 300, 'Champion de la collection', '300 cartes différentes au compteur.', (c) => c.unique),
  D('cards-400', 'collection', 400, "Écurie d'exception", '400 cartes différentes réunies.', (c) => c.unique),

  D('copies-10', 'collection', 10, 'Garage encombré', '10 cartes au total, doublons compris.', (c) => c.copies),
  D('copies-50', 'collection', 50, 'Double dose', '50 cartes possédées, doublons compris.', (c) => c.copies),
  D('copies-100', 'collection', 100, 'Stock de pièces', '100 cartes dans la collection.', (c) => c.copies),
  D('copies-200', 'collection', 200, 'Concessionnaire', '200 cartes possédées, toutes éditions confondues.', (c) => c.copies),
  D('copies-500', 'collection', 500, 'Musée privé', '500 cartes dans la collection.', (c) => c.copies),

  D('epic-1', 'collection', 1, 'Surprise au stand', 'Obtenir une première carte épique.', (c) => c.rarity.epic),
  D('epic-10', 'collection', 10, 'Épique en série', '10 cartes épiques en collection.', (c) => c.rarity.epic),
  D('epic-40', 'collection', 40, 'Écurie épique', '40 cartes épiques possédées.', (c) => c.rarity.epic),

  D('legendary-1', 'collection', 1, 'La légende entre au garage', 'Obtenir une première carte légendaire.', (c) => c.rarity.legendary),
  D('legendary-5', 'collection', 5, 'Légendes en vitrine', '5 cartes légendaires en collection.', (c) => c.rarity.legendary),
  D('legendary-15', 'collection', 15, 'Mur des légendes', '15 cartes légendaires possédées.', (c) => c.rarity.legendary),
  D('legendary-30', 'collection', 30, 'Panthéon personnel', '30 cartes légendaires réunies.', (c) => c.rarity.legendary),

  D('mythic-1', 'collection', 1, 'Mythe en carton', 'Obtenir une première carte mythique.', (c) => c.rarity.mythic),
  D('mythic-3', 'collection', 3, 'Mythes alignés', '3 cartes mythiques en collection.', (c) => c.rarity.mythic),
  D('mythic-8', 'collection', 8, 'Collection mythique', '8 cartes mythiques possédées.', (c) => c.rarity.mythic),

  D('iconic-1', 'collection', 1, "L'icône", 'Obtenir une carte iconique.', (c) => c.rarity.iconic),
  D('iconic-2', 'collection', 2, 'Double icône', '2 cartes iconiques en collection.', (c) => c.rarity.iconic),

  D('drivers-10', 'collection', 10, "Le paddock s'anime", '10 pilotes différents collectionnés.', (c) => c.drivers),
  D('drivers-50', 'collection', 50, 'Écurie de pilotes', '50 pilotes différents au garage.', (c) => c.drivers),
  D('drivers-100', 'collection', 100, 'Cent pilotes', '100 pilotes différents collectionnés.', (c) => c.drivers),
  D('drivers-150', 'collection', 150, 'Le grand plateau', '150 pilotes différents réunis.', (c) => c.drivers),

  D('teams-5', 'collection', 5, 'Cinq écuries', '5 écuries différentes en collection.', (c) => c.teams),
  D('teams-15', 'collection', 15, 'Le muret technique', '15 écuries différentes possédées.', (c) => c.teams),
  D('teams-30', 'collection', 30, 'Le paddock complet', '30 écuries différentes en collection.', (c) => c.teams),
  D('teams-45', 'collection', 45, 'Toutes les livrées', '45 écuries différentes réunies.', (c) => c.teams),

  D('circuits-10', 'collection', 10, 'Tour du monde', '10 circuits différents en collection.', (c) => c.circuits),
  D('circuits-40', 'collection', 40, 'Globe-trotter', '40 circuits différents possédés.', (c) => c.circuits),

  D('champion-1', 'collection', 1, 'Couronne', 'Première carte Champion du Monde.', (c) => c.editions['world-champion']),
  D('champion-10', 'collection', 10, 'Dynastie', '10 cartes Champion du Monde.', (c) => c.editions['world-champion']),
  D('champion-40', 'collection', 40, 'Ère des champions', '40 cartes Champion du Monde en collection.', (c) => c.editions['world-champion']),

  D('hof-1', 'collection', 1, 'Au panthéon', 'Première carte du Panthéon.', (c) => c.editions['hall-of-fame']),
  D('hof-5', 'collection', 5, 'Hall of Fame', '5 cartes du Panthéon en collection.', (c) => c.editions['hall-of-fame']),
  D('hof-12', 'collection', 12, 'Immortel', '12 cartes du Panthéon réunies.', (c) => c.editions['hall-of-fame']),

  D('first-edition-20', 'collection', 20, 'First Edition', '20 cartes Première Édition.', (c) => c.editions['first-edition']),

  D('decades-2', 'collection', 2, 'Deux époques', 'Des cartes de 2 décennies différentes.', (c) => c.decades),
  D('decades-4', 'collection', 4, 'Voyage dans le temps', 'Des cartes de 4 décennies différentes.', (c) => c.decades),
  D('decades-6', 'collection', 6, 'Historien', 'Des cartes de 6 décennies différentes.', (c) => c.decades),
  D('decades-8', 'collection', 8, "Toute l'histoire", 'Des cartes de toutes les décennies du catalogue.', (c) => c.decades),

  /* ---------------------------------------------------------- boosters */
  D('packs-1', 'boosters', 1, 'Premier paquet', 'Ouvrir son premier booster.', (_, s) => s.stats.packsOpened),
  D('packs-5', 'boosters', 5, 'Routine du stand', '5 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('packs-10', 'boosters', 10, 'Accro au stand', '10 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('packs-25', 'boosters', 25, 'Fournisseur officiel', '25 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('packs-50', 'boosters', 50, 'Collectionneur compulsif', '50 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('packs-100', 'boosters', 100, 'Centenaire du booster', '100 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('packs-200', 'boosters', 200, 'Légende du booster', '200 boosters ouverts.', (_, s) => s.stats.packsOpened),

  D('best-legendary', 'boosters', 1, 'Le tirage qui compte', 'Sortir une carte légendaire ou mieux d’un booster.', (_, s) => bestPullAtLeast(s, 'legendary')),
  D('best-mythic', 'boosters', 1, 'Tirage mythique', 'Sortir une carte mythique ou mieux d’un booster.', (_, s) => bestPullAtLeast(s, 'mythic')),
  D('best-iconic', 'boosters', 1, "Le tirage d'une vie", 'Sortir une carte iconique d’un booster.', (_, s) => bestPullAtLeast(s, 'iconic')),

  D('first-day-pack', 'boosters', 1, 'Jour de lancement', 'Ouvrir un booster le jour de la création du compte.', (_, s) => openedFirstDay(s)),

  /* ------------------------------------------------------------ marché */
  D('purchases-1', 'market', 1, 'Premier achat', 'Acheter une carte sur le marché.', (_, s) => s.stats.purchases),
  D('purchases-5', 'market', 5, 'Client fidèle', '5 cartes achetées sur le marché.', (_, s) => s.stats.purchases),
  D('purchases-15', 'market', 15, 'Habitué du marché', '15 cartes achetées.', (_, s) => s.stats.purchases),
  D('purchases-40', 'market', 40, 'Requin du marché', '40 cartes achetées.', (_, s) => s.stats.purchases),

  D('sales-1', 'market', 1, 'Première vente', 'Vendre une carte ou un doublon.', (_, s) => s.stats.sales),
  D('sales-5', 'market', 5, 'Vendeur', '5 cartes vendues.', (_, s) => s.stats.sales),
  D('sales-15', 'market', 15, 'Négociant', '15 cartes vendues.', (_, s) => s.stats.sales),

  D('earned-1000', 'market', 1000, 'Premiers F1C', 'Gagner 1 000 F1C en ventes.', (_, s) => s.stats.creditsEarned),
  D('earned-25000', 'market', 25000, 'Business florissant', 'Gagner 25 000 F1C en ventes.', (_, s) => s.stats.creditsEarned),

  /* ---------------------------------------------------------- enchères */
  D('auctions-created-1', 'auctions', 1, 'Marteau levé', 'Créer sa première enchère.', (_, s) => s.stats.auctionsCreated),
  D('auctions-created-3', 'auctions', 3, 'Commissaire-priseur', 'Créer 3 enchères.', (_, s) => s.stats.auctionsCreated),
  D('auctions-created-10', 'auctions', 10, 'Salle des ventes', 'Créer 10 enchères.', (_, s) => s.stats.auctionsCreated),

  D('auctions-won-1', 'auctions', 1, 'Adjugé', 'Remporter une enchère.', (_, s) => s.stats.auctionsWon),
  D('auctions-won-3', 'auctions', 3, 'Chasseur de lots', 'Remporter 3 enchères.', (_, s) => s.stats.auctionsWon),
  D('auctions-won-10', 'auctions', 10, 'Roi des enchères', 'Remporter 10 enchères.', (_, s) => s.stats.auctionsWon),

  D('bids-1', 'auctions', 1, 'Première offre', 'Placer sa première offre.', (_, s) => s.stats.bidsPlaced),
  D('bids-10', 'auctions', 10, 'Enchérisseur', 'Placer 10 offres.', (_, s) => s.stats.bidsPlaced),
  D('bids-50', 'auctions', 50, 'Ne lâche rien', 'Placer 50 offres.', (_, s) => s.stats.bidsPlaced),

  /* ---------------------------------------------------------- échanges */
  D('trades-1', 'trading', 1, 'Échange conclu', 'Finaliser un échange.', (_, s) => s.stats.tradesCompleted),
  D('trades-3', 'trading', 3, 'Partenaire régulier', 'Finaliser 3 échanges.', (_, s) => s.stats.tradesCompleted),
  D('trades-10', 'trading', 10, 'Courtier', 'Finaliser 10 échanges.', (_, s) => s.stats.tradesCompleted),
  D('trades-25', 'trading', 25, 'Maître des échanges', 'Finaliser 25 échanges.', (_, s) => s.stats.tradesCompleted),

  D('proposals-1', 'trading', 1, 'Proposition envoyée', 'Envoyer une proposition d’échange.', (_, s) => s.stats.tradesProposed),
  D('proposals-10', 'trading', 10, 'Négociateur', 'Envoyer 10 propositions d’échange.', (_, s) => s.stats.tradesProposed),
  D('proposals-50', 'trading', 50, 'Toujours partant', 'Envoyer 50 propositions d’échange.', (_, s) => s.stats.tradesProposed),

  /* ------------------------------------------------------------- social */
  D('friends-1', 'social', 1, 'Premier coéquipier', 'Ajouter un premier ami.', (_, s) => s.friends.length),
  D('friends-3', 'social', 3, 'Petite écurie', '3 amis dans le paddock.', (_, s) => s.friends.length),
  D('friends-10', 'social', 10, 'Le paddock au complet', '10 amis dans le paddock.', (_, s) => s.friends.length),
  D('friends-25', 'social', 25, 'Réseau F1', '25 amis dans le paddock.', (_, s) => s.friends.length),
  D('friend-code', 'social', 1, 'Connexion réelle', 'Ajouter un joueur avec son code F1-XXXXXX.', (c) => c.realFriends),

  /* ------------------------------------------------------- portefeuille */
  D('wallet-1000', 'wallet', 1000, 'Portefeuille', 'Atteindre 1 000 F1C en caisse.', (_, s) => s.credits),
  D('wallet-10000', 'wallet', 10000, 'Compte en banque', 'Atteindre 10 000 F1C en caisse.', (_, s) => s.credits),
  D('wallet-100000', 'wallet', 100000, 'Fortune du paddock', 'Atteindre 100 000 F1C en caisse.', (_, s) => s.credits),
  D('earned-100000', 'wallet', 100000, 'Machine à F1C', 'Gagner 100 000 F1C au total.', (_, s) => s.stats.creditsEarned),

  /* -------------------------------------------------------- exploration */
  D('rename', 'explorer', 1, 'Nom de code', 'Changer le pseudo du collectionneur.', (_, s) => (s.playerName !== 'Collector' ? 1 : 0)),
  D('favorite-1', 'explorer', 1, 'Coup de cœur', 'Mettre une carte en favori.', (c) => c.favorites),
  D('meme-1', 'explorer', 1, 'Mème en poche', 'Obtenir une carte de la collection meme.', (c) => c.memes),
  D('meme-25', 'explorer', 25, 'Collection meme', '25 cartes meme différentes.', (c) => c.memes),
  D('age-7', 'explorer', 7, 'Une semaine en piste', 'Compte créé depuis 7 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('age-30', 'explorer', 30, 'Un mois au paddock', 'Compte créé depuis 30 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('secret-jojo', 'explorer', 1, 'Le code du stand', 'Trouver et activer le code secret du portefeuille.', (_, s) => (s.infiniteCredits ? 1 : 0)),

  /* ---------------------------------------------- collection, new waves */
  D('liveries-1', 'collection', 1, 'Livrée au garage', 'Obtenir une première carte Livrée.', (c) => c.liveries),
  D('liveries-10', 'collection', 10, 'Défilé de livrées', '10 livrées différentes en collection.', (c) => c.liveries),
  D('liveries-50', 'collection', 50, 'Le musée des machines', '50 livrées différentes réunies.', (c) => c.liveries),
  D('principals-1', 'collection', 1, 'Le patron', 'Obtenir une première carte Directeur.', (c) => c.principals),
  D('principals-5', 'collection', 5, 'Salle des patrons', '5 directeurs différents en collection.', (c) => c.principals),
  D('principals-10', 'collection', 10, 'Tous les patrons', 'Les 10 directeurs du catalogue réunis.', (c) => c.principals),
  D('iconic-drivers-1', 'collection', 1, 'Icône au volant', 'Obtenir un pilote iconique.', (c) => c.iconicDrivers),
  D('mythic-teams-1', 'collection', 1, 'Écurie mythique', 'Obtenir une carte d’écurie mythique.', (c) => c.mythicTeams),
  D('legendary-circuits-1', 'collection', 1, 'Temple légendaire', 'Obtenir un circuit légendaire ou iconique.', (c) => c.legendaryCircuits),
  D('duplicates-100', 'collection', 100, 'Doublons en stock', '100 cartes en double dans le garage.', (c) => c.duplicates),
  D('duplicates-500', 'collection', 500, 'Entrepôt de doublons', '500 cartes en double dans le garage.', (c) => c.duplicates),
  D('unique-500', 'collection', 500, 'Cinq cents modèles', '500 cartes différentes possédées.', (c) => c.unique),
  D('unique-600', 'collection', 600, 'Six cents modèles', '600 cartes différentes possédées.', (c) => c.unique),
  D('unique-700', 'collection', 700, 'Sept cents modèles', '700 cartes différentes possédées.', (c) => c.unique),
  D('unique-800', 'collection', 800, 'Huit cents modèles', '800 cartes différentes possédées.', (c) => c.unique),
  D('unique-900', 'collection', 900, 'Neuf cents modèles', '900 cartes différentes possédées.', (c) => c.unique),
  D('unique-1000', 'collection', 1000, 'Mille cartes', '1 000 cartes différentes possédées.', (c) => c.unique),
  D('favorites-10', 'collection', 10, 'Dix préférées', '10 cartes mises en favori.', (c) => c.favorites),
  D('favorites-25', 'collection', 25, 'Vitrine personnelle', '25 cartes mises en favori.', (c) => c.favorites),
  D('value-100k', 'collection', 100000, 'Collection à 100 000', 'La collection atteint 100 000 F1C de valeur catalogue.', (c) => c.collectionValue),
  D('value-500k', 'collection', 500000, 'Collection à 500 000', 'La collection atteint 500 000 F1C de valeur catalogue.', (c) => c.collectionValue),
  D('value-1m', 'collection', 1000000, 'Collection millionnaire', 'La collection atteint 1 000 000 F1C de valeur catalogue.', (c) => c.collectionValue),
  D('drivers-200', 'collection', 200, 'Deux cents pilotes', '200 pilotes différents possédés.', (c) => c.drivers),
  D('circuits-50', 'collection', 50, 'Cinquante circuits', '50 circuits différents possédés.', (c) => c.circuits),

  /* ------------------------------------------------------- grail cards */
  D('grail-fangio', 'collection', 1, 'Fangio dans le garage', 'Posséder une carte de Juan Manuel Fangio.', (c) => c.tags['Juan Manuel Fangio'] ?? 0),
  D('grail-clark', 'collection', 1, 'Clark dans le garage', 'Posséder une carte de Jim Clark.', (c) => c.tags['Jim Clark'] ?? 0),
  D('grail-senna', 'collection', 1, 'Senna dans le garage', 'Posséder une carte d’Ayrton Senna.', (c) => c.tags['Ayrton Senna'] ?? 0),
  D('grail-schumacher', 'collection', 1, 'Schumacher dans le garage', 'Posséder une carte de Michael Schumacher.', (c) => c.tags['Michael Schumacher'] ?? 0),
  D('grail-prost', 'collection', 1, 'Prost dans le garage', 'Posséder une carte d’Alain Prost.', (c) => c.tags['Alain Prost'] ?? 0),
  D('grail-lauda', 'collection', 1, 'Lauda dans le garage', 'Posséder une carte de Niki Lauda.', (c) => c.tags['Niki Lauda'] ?? 0),
  D('grail-stewart', 'collection', 1, 'Stewart dans le garage', 'Posséder une carte de Jackie Stewart.', (c) => c.tags['Jackie Stewart'] ?? 0),
  D('grail-hamilton', 'collection', 1, 'Hamilton dans le garage', 'Posséder une carte de Lewis Hamilton.', (c) => c.tags['Lewis Hamilton'] ?? 0),
  D('grail-verstappen', 'collection', 1, 'Verstappen dans le garage', 'Posséder une carte de Max Verstappen.', (c) => c.tags['Max Verstappen'] ?? 0),
  D('grail-ascari', 'collection', 1, 'Ascari dans le garage', 'Posséder une carte d’Alberto Ascari.', (c) => c.tags['Alberto Ascari'] ?? 0),

  /* ------------------------------------------- teams, nations, decades */
  D('ferrari-5', 'collection', 5, 'Ferrari en force', '5 cartes liées à Ferrari.', (c) => c.tags['Ferrari'] ?? 0),
  D('mclaren-5', 'collection', 5, 'McLaren en force', '5 cartes liées à McLaren.', (c) => c.tags['McLaren'] ?? 0),
  D('williams-5', 'collection', 5, 'Williams en force', '5 cartes liées à Williams.', (c) => c.tags['Williams'] ?? 0),
  D('lotus-5', 'collection', 5, 'Lotus en force', '5 cartes liées à Team Lotus.', (c) => c.tags['Team Lotus'] ?? 0),
  D('redbull-5', 'collection', 5, 'Red Bull en force', '5 cartes liées à Red Bull Racing.', (c) => c.tags['Red Bull Racing'] ?? 0),
  D('mercedes-5', 'collection', 5, 'Mercedes en force', '5 cartes liées à Mercedes.', (c) => c.tags['Mercedes'] ?? 0),
  D('gb-10', 'collection', 10, 'Dix cartes britanniques', '10 cartes de Grande-Bretagne.', (c) => c.tags['GB'] ?? 0),
  D('it-10', 'collection', 10, 'Dix cartes italiennes', '10 cartes d’Italie.', (c) => c.tags['IT'] ?? 0),
  D('decade-1980-5', 'collection', 5, 'Cinq cartes des années 80', '5 cartes datées des années 1980.', (c) => c.decadeCounts[1980] ?? 0),
  D('decade-1990-5', 'collection', 5, 'Cinq cartes des années 90', '5 cartes datées des années 1990.', (c) => c.decadeCounts[1990] ?? 0),

  /* -------------------------------------------------- boosters, new */
  D('packs-300', 'boosters', 300, 'Trois cents boosters', '300 boosters ouverts.', (_, s) => s.stats.packsOpened),
  D('classic-10', 'boosters', 10, 'Dix classiques', '10 boosters Classique ouverts.', (c) => c.classicPacks),
  D('classic-50', 'boosters', 50, 'Cinquante classiques', '50 boosters Classique ouverts.', (c) => c.classicPacks),
  D('classic-100', 'boosters', 100, 'Cent classiques', '100 boosters Classique ouverts.', (c) => c.classicPacks),
  D('ultra-1', 'boosters', 1, 'Premier ULTRA', 'Ouvrir son premier booster ULTRA.', (c) => c.ultraPacks),
  D('ultra-5', 'boosters', 5, 'Cinq ULTRA', '5 boosters ULTRA ouverts.', (c) => c.ultraPacks),
  D('ultra-10', 'boosters', 10, 'Dix ULTRA', '10 boosters ULTRA ouverts.', (c) => c.ultraPacks),
  D('ultra-25', 'boosters', 25, 'Vingt-cinq ULTRA', '25 boosters ULTRA ouverts.', (c) => c.ultraPacks),
  D('cards-obtained-500', 'collection', 500, 'Cinq cents cartes obtenues', '500 cartes obtenues depuis le début, toutes sources confondues.', (_, s) => s.stats.cardsObtained),
  D('cards-obtained-1000', 'collection', 1000, 'Mille cartes obtenues', '1 000 cartes obtenues depuis le début, toutes sources confondues.', (_, s) => s.stats.cardsObtained),
  D('cards-obtained-2500', 'collection', 2500, 'Deux mille cinq cents cartes obtenues', '2 500 cartes obtenues depuis le début, toutes sources confondues.', (_, s) => s.stats.cardsObtained),
  D('best-value-50k', 'boosters', 50000, 'Tirage à 50 000', 'Sortir une carte dont la valeur catalogue atteint 50 000 F1C.', (c) => c.bestPullValue),
  D('best-value-100k', 'boosters', 100000, 'Tirage à 100 000', 'Sortir une carte dont la valeur catalogue atteint 100 000 F1C.', (c) => c.bestPullValue),

  /* ----------------------------------------------------- marché, new */
  D('purchases-100', 'market', 100, 'Cent achats', '100 cartes achetées sur le marché.', (_, s) => s.stats.purchases),
  D('purchases-200', 'market', 200, 'Deux cents achats', '200 cartes achetées sur le marché.', (_, s) => s.stats.purchases),
  D('sales-30', 'market', 30, 'Trente ventes', '30 cartes vendues.', (_, s) => s.stats.sales),
  D('sales-50', 'market', 50, 'Cinquante ventes', '50 cartes vendues.', (_, s) => s.stats.sales),
  D('sales-100', 'market', 100, 'Cent ventes', '100 cartes vendues.', (_, s) => s.stats.sales),
  D('earned-250k-market', 'wallet', 250000, 'Deux cent cinquante mille gagnés', 'Gagner 250 000 F1C au total.', (_, s) => s.stats.creditsEarned),
  D('earned-500k-market', 'wallet', 500000, 'Cinq cent mille gagnés', 'Gagner 500 000 F1C au total.', (_, s) => s.stats.creditsEarned),
  D('earned-1m-market', 'wallet', 1000000, 'Un million gagné', 'Gagner 1 000 000 F1C au total.', (_, s) => s.stats.creditsEarned),
  D('listings-1', 'market', 1, 'En vitrine', 'Mettre une carte en vente.', (c) => c.listings),
  D('listings-5', 'market', 5, 'Cinq annonces', 'Avoir 5 annonces actives.', (c) => c.listings),
  D('listings-10', 'market', 10, 'Dix annonces', 'Avoir 10 annonces actives.', (c) => c.listings),
  D('watched-10', 'market', 10, 'Dix surveillées', 'Surveiller 10 cartes au marché.', (c) => c.watched),
  D('watched-25', 'market', 25, 'Vingt-cinq surveillées', 'Surveiller 25 cartes au marché.', (c) => c.watched),

  /* ---------------------------------------------------- enchères, new */
  D('auctions-created-25', 'auctions', 25, 'Vingt-cinq lots', 'Créer 25 enchères.', (_, s) => s.stats.auctionsCreated),
  D('auctions-created-50', 'auctions', 50, 'Cinquante lots', 'Créer 50 enchères.', (_, s) => s.stats.auctionsCreated),
  D('auctions-won-25', 'auctions', 25, 'Vingt-cinq lots gagnés', 'Remporter 25 enchères.', (_, s) => s.stats.auctionsWon),
  D('auctions-won-50', 'auctions', 50, 'Cinquante lots gagnés', 'Remporter 50 enchères.', (_, s) => s.stats.auctionsWon),
  D('bids-100', 'auctions', 100, 'Cent offres', 'Placer 100 offres.', (_, s) => s.stats.bidsPlaced),
  D('bids-200', 'auctions', 200, 'Deux cents offres', 'Placer 200 offres.', (_, s) => s.stats.bidsPlaced),
  D('active-auctions-1', 'auctions', 1, 'Lot en cours', 'Avoir une de vos enchères en cours.', (c) => c.activeAuctions),
  D('active-auctions-5', 'auctions', 5, 'Cinq lots en cours', 'Avoir 5 de vos enchères en cours.', (c) => c.activeAuctions),

  /* ---------------------------------------------------- échanges, new */
  D('trades-50', 'trading', 50, 'Cinquante échanges', 'Finaliser 50 échanges.', (_, s) => s.stats.tradesCompleted),
  D('trades-100', 'trading', 100, 'Cent échanges', 'Finaliser 100 échanges.', (_, s) => s.stats.tradesCompleted),
  D('proposals-100', 'trading', 100, 'Cent propositions', 'Envoyer 100 propositions d’échange.', (_, s) => s.stats.tradesProposed),
  D('proposals-200', 'trading', 200, 'Deux cents propositions', 'Envoyer 200 propositions d’échange.', (_, s) => s.stats.tradesProposed),
  D('active-trades-1', 'trading', 1, 'Échange en cours', 'Avoir un échange en attente.', (c) => c.activeTrades),

  /* ------------------------------------------------------ social, new */
  D('friends-50', 'social', 50, 'Cinquante amis', '50 amis dans le paddock.', (_, s) => s.friends.length),
  D('real-friends-3', 'social', 3, 'Trois vrais joueurs', 'Ajouter 3 joueurs avec leur code.', (c) => c.realFriends),
  D('real-friends-5', 'social', 5, 'Cinq vrais joueurs', 'Ajouter 5 joueurs avec leur code.', (c) => c.realFriends),
  D('real-friends-10', 'social', 10, 'Dix vrais joueurs', 'Ajouter 10 joueurs avec leur code.', (c) => c.realFriends),
  D('gifts-1', 'social', 1, 'Premier cadeau', 'Recevoir un cadeau d’un ami.', (c) => c.giftClaims),
  D('gifts-5', 'social', 5, 'Cinq cadeaux', 'Recevoir 5 cadeaux d’amis.', (c) => c.giftClaims),

  /* -------------------------------------------------- portefeuille, new */
  D('wallet-500k', 'wallet', 500000, 'Demi-million', 'Atteindre 500 000 F1C en caisse.', (_, s) => s.credits),
  D('wallet-1m', 'wallet', 1000000, 'Millionnaire F1C', 'Atteindre 1 000 000 F1C en caisse.', (_, s) => s.credits),
  D('spent-100k', 'wallet', 100000, 'Cent mille dépensés', 'Dépenser 100 000 F1C au total.', (_, s) => s.stats.creditsSpent),
  D('spent-500k', 'wallet', 500000, 'Cinq cent mille dépensés', 'Dépenser 500 000 F1C au total.', (_, s) => s.stats.creditsSpent),

  /* -------------------------------------------------- exploration, new */
  D('age-60', 'explorer', 60, 'Deux mois au paddock', 'Compte créé depuis 60 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('age-90', 'explorer', 90, 'Trois mois au paddock', 'Compte créé depuis 90 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('age-180', 'explorer', 180, 'Six mois au paddock', 'Compte créé depuis 180 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('age-365', 'explorer', 365, 'Un an au paddock', 'Compte créé depuis 365 jours.', (_, s) => Math.floor((Date.now() - s.createdAt) / DAY)),
  D('activity-10', 'explorer', 10, 'Dix événements', '10 événements dans le journal d’activité.', (c) => c.activity),
  D('activity-50', 'explorer', 50, 'Cinquante événements', '50 événements dans le journal d’activité.', (c) => c.activity),
  D('achievements-50', 'explorer', 50, 'Cinquante succès', 'Décrocher 50 succès.', (_, s) => s.achievements.length),
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((def) => [def.id, def]));

export const ACHIEVEMENT_TOTAL = ACHIEVEMENTS.length;

export function achievementValue(def: AchievementDef, state: GameState): number {
  const raw = def.value(achievementContext(state), state);
  if (!Number.isFinite(raw)) return def.target;
  return Math.max(0, Math.min(def.target, Math.floor(raw)));
}

export function achievementUnlocked(def: AchievementDef, state: GameState): boolean {
  return state.achievements.some((entry) => entry.id === def.id);
}

export function unlockedCount(state: GameState): number {
  return state.achievements.length;
}

/**
 * Credit value of each prime, tuned by how long the objective takes and how
 * rare the required pull is. Within a ladder, a higher step pays more than
 * the step before it; this table holds the base values and the economy dial
 * applies the final multiplier.
 */
export const ACHIEVEMENT_REWARD_SCALE = 0.35;

export const ACHIEVEMENT_REWARDS: Record<string, number> = {
  /* collection */
  'cards-1': 250,
  'cards-5': 500,
  'cards-10': 800,
  'cards-25': 1500,
  'cards-50': 2500,
  'cards-100': 4000,
  'cards-150': 5500,
  'cards-200': 7500,
  'cards-300': 10000,
  'cards-400': 15000,
  'copies-10': 300,
  'copies-50': 800,
  'copies-100': 1500,
  'copies-200': 3000,
  'copies-500': 8000,
  'epic-1': 500,
  'epic-10': 1500,
  'epic-40': 4000,
  'legendary-1': 1000,
  'legendary-5': 2000,
  'legendary-15': 3500,
  'legendary-30': 6000,
  'mythic-1': 2500,
  'mythic-3': 4000,
  'mythic-8': 8000,
  'iconic-1': 6000,
  'iconic-2': 12000,
  'drivers-10': 600,
  'drivers-50': 1800,
  'drivers-100': 3500,
  'drivers-150': 5500,
  'teams-5': 500,
  'teams-15': 1200,
  'teams-30': 2500,
  'teams-45': 4000,
  'circuits-10': 600,
  'circuits-40': 2000,
  'champion-1': 800,
  'champion-10': 2500,
  'champion-40': 6000,
  'hof-1': 800,
  'hof-5': 2000,
  'hof-12': 4500,
  'first-edition-20': 2500,
  'decades-2': 500,
  'decades-4': 1200,
  'decades-6': 2500,
  'decades-8': 5000,
  /* boosters */
  'packs-1': 250,
  'packs-5': 500,
  'packs-10': 800,
  'packs-25': 1500,
  'packs-50': 2500,
  'packs-100': 4500,
  'packs-200': 8000,
  'best-legendary': 1000,
  'best-mythic': 3000,
  'best-iconic': 10000,
  'first-day-pack': 300,
  /* market */
  'purchases-1': 250,
  'purchases-5': 600,
  'purchases-15': 1200,
  'purchases-40': 3000,
  'sales-1': 250,
  'sales-5': 600,
  'sales-15': 1200,
  'earned-1000': 500,
  'earned-25000': 2500,
  /* auctions */
  'auctions-created-1': 250,
  'auctions-created-3': 600,
  'auctions-created-10': 1500,
  'auctions-won-1': 400,
  'auctions-won-3': 1000,
  'auctions-won-10': 3000,
  'bids-1': 200,
  'bids-10': 700,
  'bids-50': 2000,
  /* trading */
  'trades-1': 500,
  'trades-3': 1200,
  'trades-10': 3000,
  'trades-25': 7000,
  'proposals-1': 250,
  'proposals-10': 800,
  'proposals-50': 2500,
  /* social */
  'friends-1': 300,
  'friends-3': 600,
  'friends-10': 1500,
  'friends-25': 3000,
  'friend-code': 600,
  /* wallet */
  'wallet-1000': 400,
  'wallet-10000': 1200,
  'wallet-100000': 6000,
  'earned-100000': 8000,
  /* explorer */
  rename: 250,
  'favorite-1': 250,
  'meme-1': 400,
  'meme-25': 1500,
  'age-7': 800,
  'age-30': 2500,
  'secret-jojo': 5000,
  /* new waves: collection */
  'liveries-1': 400, 'liveries-10': 1200, 'liveries-50': 4000,
  'principals-1': 600, 'principals-5': 2500, 'principals-10': 8000,
  'iconic-drivers-1': 4000, 'mythic-teams-1': 3500, 'legendary-circuits-1': 2500,
  'duplicates-100': 500, 'duplicates-500': 2000,
  'unique-500': 15500, 'unique-600': 17000, 'unique-700': 18500, 'unique-800': 20000, 'unique-900': 21500, 'unique-1000': 23000,
  'favorites-10': 600, 'favorites-25': 1500,
  'value-100k': 1500, 'value-500k': 4000, 'value-1m': 8000,
  'drivers-200': 7000, 'circuits-50': 3000,
  /* grail cards */
  'grail-fangio': 1000, 'grail-clark': 1000, 'grail-senna': 1500, 'grail-schumacher': 1500, 'grail-prost': 1000,
  'grail-lauda': 1000, 'grail-stewart': 1000, 'grail-hamilton': 1500, 'grail-verstappen': 1500, 'grail-ascari': 1000,
  /* teams, nations, decades */
  'ferrari-5': 800, 'mclaren-5': 800, 'williams-5': 800, 'lotus-5': 800, 'redbull-5': 800, 'mercedes-5': 800,
  'gb-10': 1200, 'it-10': 1200, 'decade-1980-5': 1000, 'decade-1990-5': 1000,
  /* boosters */
  'packs-300': 9000, 'classic-10': 600, 'classic-50': 2000, 'classic-100': 3500,
  'ultra-1': 1000, 'ultra-5': 2500, 'ultra-10': 4000, 'ultra-25': 8000,
  'cards-obtained-500': 1500, 'cards-obtained-1000': 2500, 'cards-obtained-2500': 5000,
  'best-value-50k': 4000, 'best-value-100k': 8000,
  /* market */
  'purchases-100': 5000, 'purchases-200': 9000, 'sales-30': 1500, 'sales-50': 2500, 'sales-100': 4500,
  'earned-250k-market': 9000, 'earned-500k-market': 12000, 'earned-1m-market': 17000,
  'listings-1': 400, 'listings-5': 1000, 'listings-10': 1800, 'watched-10': 600, 'watched-25': 1200,
  /* auctions */
  'auctions-created-25': 2500, 'auctions-created-50': 4500, 'auctions-won-25': 3500, 'auctions-won-50': 6000,
  'bids-100': 2500, 'bids-200': 4500, 'active-auctions-1': 300, 'active-auctions-5': 900,
  /* trading */
  'trades-50': 8000, 'trades-100': 12000, 'proposals-100': 3000, 'proposals-200': 5000, 'active-trades-1': 300,
  /* social */
  'friends-50': 5000, 'real-friends-3': 900, 'real-friends-5': 1500, 'real-friends-10': 3000, 'gifts-1': 600, 'gifts-5': 2000,
  /* wallet */
  'wallet-500k': 8000, 'wallet-1m': 14000, 'spent-100k': 1800, 'spent-500k': 6000,
  /* explorer */
  'age-60': 2800, 'age-90': 3200, 'age-180': 4500, 'age-365': 7000, 'activity-10': 500, 'activity-50': 1500, 'achievements-50': 3000,
};

export function achievementReward(def: AchievementDef): number {
  const base = ACHIEVEMENT_REWARDS[def.id] ?? 250;
  const scaled = Math.round((base * ACHIEVEMENT_REWARD_SCALE) / 10) * 10;
  return Math.max(50, scaled);
}

/** Achievements unlocked but whose prime has not been collected yet. */
export function unclaimedAchievements(state: GameState): AchievementDef[] {
  const unclaimed: AchievementDef[] = [];
  for (const entry of state.achievements) {
    if (entry.claimedAt) continue;
    const def = ACHIEVEMENT_BY_ID.get(entry.id);
    if (def) unclaimed.push(def);
  }
  return unclaimed;
}

export function unclaimedCount(state: GameState): number {
  return unclaimedAchievements(state).length;
}

export function unclaimedCredits(state: GameState): number {
  return unclaimedAchievements(state).reduce((sum, def) => sum + achievementReward(def), 0);
}

/**
 * Appends every achievement whose target is met but that is not saved yet.
 * Returns the original state object when nothing changes, so the store can
 * skip a render and a save.
 */
export function withAchievements(state: GameState, now: number): GameState {
  const owned = new Set(state.achievements.map((entry) => entry.id));
  const fresh: Array<{ id: string; at: number }> = [];
  for (const def of ACHIEVEMENTS) {
    if (owned.has(def.id)) continue;
    if (achievementValue(def, state) >= def.target) fresh.push({ id: def.id, at: now });
  }
  if (fresh.length === 0) return state;
  return { ...state, achievements: [...state.achievements, ...fresh] };
}
