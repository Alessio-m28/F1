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
  favorites: number;
  drivers: number;
  teams: number;
  circuits: number;
  memes: number;
  rarity: Record<RarityKey, number>;
  editions: Record<EditionKey, number>;
  decades: number;
  realFriends: number;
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
  const memes = new Set<string>();
  const decades = new Set<number>();
  let favorites = 0;

  for (const owned of state.collection) {
    const card = CARD_BY_ID.get(owned.cardId);
    if (!card) continue;
    rarity[card.rarity] += 1;
    editions[card.edition] += 1;
    if (owned.favorite) favorites += 1;
    if (card.category === 'driver') drivers.add(card.refId);
    else if (card.category === 'team') teams.add(card.refId);
    else if (card.category === 'circuit') circuits.add(card.refId);
    else if (card.category === 'meme') memes.add(card.refId);
    const year = card.year ?? card.firstYear;
    if (year) decades.add(Math.floor(year / 10) * 10);
  }

  return {
    copies: state.collection.length,
    unique: new Set(state.collection.map((c) => c.cardId)).size,
    favorites,
    drivers: drivers.size,
    teams: teams.size,
    circuits: circuits.size,
    memes: memes.size,
    rarity,
    editions,
    decades: decades.size,
    realFriends: state.friends.filter((f) => Boolean(f.code)).length,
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
 * rare the required pull is. Bigger goals always pay more than the smaller
 * step before them; the table is the single place to rebalance the economy.
 */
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
};

export function achievementReward(def: AchievementDef): number {
  return ACHIEVEMENT_REWARDS[def.id] ?? 250;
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
