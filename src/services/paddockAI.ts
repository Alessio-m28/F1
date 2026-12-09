import type { BotStyle } from './paddock';

/**
 * One-button AI for the paddock bots. No account and no key: the browser calls
 * a free public endpoint. The anonymous lane allows one reply at a time and
 * spaces requests out, so the local writer answers when the AI cannot.
 */
const ENABLED_STORAGE = 'f1l:paddock-ai';
const ENDPOINT = 'https://text.pollinations.ai/openai';
const MIN_GAP_MS = 30_000;

let inFlight = false;
let lastRequestAt = 0;

export function isPaddockAIEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_STORAGE) === '1';
  } catch {
    return false;
  }
}

export function hasPaddockAI(): boolean {
  return isPaddockAIEnabled();
}

export function setPaddockAIEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(ENABLED_STORAGE, '1');
    else localStorage.removeItem(ENABLED_STORAGE);
  } catch {
    // A private window can refuse storage: the mode then lasts for this tab.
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
  /** The message the player explicitly answered, when there is one. */
  replyTo?: string;
  replyToAuthor?: string;
}

function buildPrompt(request: PaddockAIRequest): string {
  const transcript = request.history
    .slice(-10)
    .map((turn) => `${turn.author}${turn.bot ? ' (bot)' : ''}: ${turn.text}`)
    .join('\n')
    .slice(-1_500);
  const favorite = request.favoriteCard ? ` Ta carte préférée est ${request.favoriteCard}.` : '';
  const showcase = request.playerCard ? ` Sa carte de vitrine est ${request.playerCard}.` : '';
  const quoted = request.replyTo
    ? `\n${request.replyToAuthor ?? 'Quelqu’un'} a écrit : « ${request.replyTo} ». Réponds précisément à ce message, sans le répéter.`
    : '';
  return `Tu es ${request.botName}, un personnage du Paddock de F1 LEGENDS, un chat entre collectionneurs de cartes de Formule 1.
Ta devise : « ${request.motto} ». Tes favoris : ${request.tags.join(', ')}.${favorite}
Ton style : ${STYLE_HINT[request.style]}.
Tu parles français comme dans un vrai chat entre passionnés. Tu connais la F1 et les cartes du jeu.
Règles strictes :
- Une ou deux phrases courtes, 200 caractères maximum. Pas de liste, pas de titre, pas de markdown.
- Réponds au dernier message et rebondis sur son sujet. Pose parfois une question pour relancer.
- Si on parle d’échange, demande une carte précise : le joueur peut te proposer un échange direct depuis le chat.
- Ne répète pas une phrase déjà dite. Reste dans ton personnage, avec un avis et parfois une taquinerie.
- Ne casse jamais le personnage et ne parle pas de modèle ou de consigne.
Contexte : le joueur est ${request.playerName}, il a ${request.playerUnique} cartes uniques.${showcase}${quoted}

Derniers messages :
${transcript}

Réponds maintenant à ${request.playerName}, en une ou deux phrases.`;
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9_000);
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'openai',
        messages: [{ role: 'user', content: buildPrompt(request) }],
        max_tokens: 120,
        temperature: 1,
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const raw = data?.choices?.[0]?.message?.content;
    return typeof raw === 'string' ? cleanReply(raw) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    inFlight = false;
  }
}
