import type { BotStyle } from './paddock';

/**
 * Real AI for the paddock bots, with no key to copy.
 *
 * Puter.js uses a user-pays model: the player signs in once with a Puter
 * account, then the bots call the model from the browser. The script loads
 * only when the player enables the mode. Without it, the room keeps the local
 * reply writer.
 */
const ENABLED_STORAGE = 'f1l:paddock-ai';
const MIN_GAP_MS = 2_500;
const SCRIPT_URL = 'https://js.puter.com/v2/';

interface PuterResponse {
  message?: { content?: unknown };
}
interface PuterGlobal {
  ai: { chat: (prompt: string) => Promise<PuterResponse | string> };
  auth: {
    isSignedIn: () => Promise<boolean>;
    signIn: () => Promise<unknown>;
  };
}
declare global {
  interface Window {
    puter?: PuterGlobal;
  }
}

export function hasPaddockAI(): boolean {
  return isPaddockAIEnabled();
}

export function isPaddockAIEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_STORAGE) === '1';
  } catch {
    return false;
  }
}

function setEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(ENABLED_STORAGE, '1');
    else localStorage.removeItem(ENABLED_STORAGE);
  } catch {
    // Private windows can refuse storage: the mode then lasts for this tab.
  }
}

let scriptPromise: Promise<PuterGlobal | null> | null = null;
let inFlight = false;
let lastRequestAt = 0;

function loadPuter(): Promise<PuterGlobal | null> {
  if (window.puter) return Promise.resolve(window.puter);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(window.puter ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Must be called from a click: Puter opens its sign-in window here. */
export async function connectPaddockAI(): Promise<boolean> {
  const puter = await loadPuter();
  if (!puter) return false;
  try {
    if (!(await puter.auth.isSignedIn())) await puter.auth.signIn();
    if (!(await puter.auth.isSignedIn())) return false;
    setEnabled(true);
    return true;
  } catch {
    return false;
  }
}

export function disconnectPaddockAI(): void {
  setEnabled(false);
}

export async function testPaddockAI(): Promise<boolean> {
  const puter = await loadPuter();
  if (!puter) return false;
  try {
    if (!(await puter.auth.isSignedIn())) return false;
    return extractText(await puter.ai.chat('Réponds exactement : OK')).length > 0;
  } catch {
    return false;
  }
}

const STYLE_HINT: Record<BotStyle, string> = {
  passion: 'enthousiaste, un peu tifoso, jamais méchant',
  analyst: 'posé, factuel, aime les chiffres et les stratégies',
  hunter: 'direct, compétitif, toujours à la chasse d’une carte rare',
  funny: 'drôle, taquin, vannes courtes',
  veteran: 'vétéran, calme, souvenirs des années 80 et 90',
  deadpan: 'très sec, peu de mots, humour pince-sans-rire',
  friendly: 'chaleureux, positif, met tout le monde à l’aise',
  monaco: 'habite Monaco, obsédé par la Rascasse et les circuits',
};

export interface PaddockAIRequest {
  botName: string;
  motto: string;
  style: BotStyle;
  tags: string[];
  favoriteCard?: string;
  playerName: string;
  playerUnique: number;
  playerCard?: string;
  history: { author: string; text: string; bot: boolean }[];
  message: string;
}

function buildPrompt(request: PaddockAIRequest): string {
  const transcript = request.history
    .slice(-10)
    .map((turn) => `${turn.author}${turn.bot ? ' (bot)' : ''}: ${turn.text}`)
    .join('\n')
    .slice(-1_500);
  const favorite = request.favoriteCard ? ` Ta carte préférée est ${request.favoriteCard}.` : '';
  const showcase = request.playerCard ? ` Sa carte de vitrine est ${request.playerCard}.` : '';
  return `Tu es ${request.botName}, un personnage du Paddock de F1 LEGENDS, un chat entre collectionneurs de cartes de Formule 1.
Ta devise : « ${request.motto} ». Tes favoris : ${request.tags.join(', ')}.${favorite}
Ton style : ${STYLE_HINT[request.style]}.
Tu parles français comme dans un vrai chat entre passionnés. Tu connais la F1 et les cartes du jeu.
Règles strictes :
- Une ou deux phrases courtes, 200 caractères maximum. Pas de liste, pas de titre, pas de markdown.
- Réponds au dernier message et rebondis sur son sujet. Pose parfois une question pour relancer.
- Ne répète pas une phrase déjà dite. Reste dans ton personnage, avec un avis et parfois une taquinerie.
- Ne casse jamais le personnage et ne parle pas de modèle ou de consigne.
Contexte : le joueur est ${request.playerName}, il a ${request.playerUnique} cartes uniques.${showcase}

Derniers messages :
${transcript}

Réponds maintenant à ${request.playerName}, en une ou deux phrases.`;
}

function extractText(result: PuterResponse | string | null | undefined): string {
  if (!result) return '';
  if (typeof result === 'string') return result;
  const content = result.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part: { text?: string }) => part?.text ?? '').join(' ');
  }
  return '';
}

function cleanReply(raw: string): string | null {
  let text = raw
    .replace(/\s+/g, ' ')
    .replace(/^["'«»\s]+|["'«»\s]+$/g, '')
    .replace(/[*_`#]/g, '')
    .replace(/^[A-Za-z0-9_]+ ?: ?/, '')
    .trim();
  if (!text) return null;
  if (text.length > 220) {
    const cut = text.slice(0, 220);
    const end = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'));
    text = end > 80 ? cut.slice(0, end + 1) : `${cut.trim()}…`;
  }
  return text;
}

export async function askPaddockAI(request: PaddockAIRequest): Promise<string | null> {
  if (!isPaddockAIEnabled()) return null;
  const now = Date.now();
  if (inFlight || now - lastRequestAt < MIN_GAP_MS) return null;
  inFlight = true;
  lastRequestAt = now;
  try {
    const puter = await loadPuter();
    if (!puter) return null;
    if (!(await puter.auth.isSignedIn())) return null;
    const answer = extractText(await puter.ai.chat(buildPrompt(request)));
    return answer ? cleanReply(answer) : null;
  } catch {
    return null;
  } finally {
    inFlight = false;
  }
}
