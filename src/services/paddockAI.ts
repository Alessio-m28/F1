import type { BotStyle } from './paddock';

/**
 * Optional Gemini mode for the paddock bots. The player pastes a free Google
 * AI Studio key; it stays in this browser and goes only to Google. Without a
 * key (or on any error) the room uses the local reply writer.
 */
const KEY_STORAGE = 'f1l:paddock-ai-key';
const MODELS = ['gemini-flash-latest', 'gemini-2.5-flash'];
const REQUEST_TIMEOUT_MS = 7_000;
const MIN_GAP_MS = 2_500;

let inFlight = false;
let lastRequestAt = 0;

export function getPaddockAIKey(): string {
  try {
    return (localStorage.getItem(KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function hasPaddockAI(): boolean {
  return getPaddockAIKey().length >= 20;
}

export function setPaddockAIKey(key: string): void {
  try {
    localStorage.setItem(KEY_STORAGE, key.trim());
  } catch {
    // A private window can refuse storage: the key then lasts for this tab only.
  }
}

export function clearPaddockAIKey(): void {
  try {
    localStorage.removeItem(KEY_STORAGE);
  } catch {
    // Nothing to clear.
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

async function callGemini(key: string, prompt: string, maxTokens: number): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    for (const model of MODELS) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 1,
              topP: 0.95,
              maxOutputTokens: maxTokens,
            },
          }),
        },
      );
      if (response.status === 404) continue;
      if (!response.ok) return null;
      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts)) return null;
      return parts.map((part: { text?: string }) => part.text ?? '').join(' ');
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Returns true only when Google accepts the key and the model answers. */
export async function testPaddockAIKey(key: string): Promise<boolean> {
  const clean = key.trim();
  if (clean.length < 20) return false;
  const answer = await callGemini(clean, 'Réponds exactement : OK', 8);
  return answer !== null;
}

export async function askPaddockAI(request: PaddockAIRequest): Promise<string | null> {
  const key = getPaddockAIKey();
  if (!key) return null;
  const now = Date.now();
  if (inFlight || now - lastRequestAt < MIN_GAP_MS) return null;
  inFlight = true;
  lastRequestAt = now;
  try {
    const answer = await callGemini(key, buildPrompt(request), 120);
    return answer ? cleanReply(answer) : null;
  } finally {
    inFlight = false;
  }
}
