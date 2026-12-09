import { useEffect, useMemo, useState } from 'react';
import { Search, Tag } from 'lucide-react';
import { CARD_BY_ID, cardSearchText } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import { useGame } from '../hooks/useGame';
import { CreditIcon } from './CreditIcon';
import { SALE_FEE_PERCENT, buildMarketContext, feeFor, netProceeds, priceOf } from '../services/economy';
import { gameStore } from '../services/game';
import { committedCardUids } from '../services/world';
import { formatCredits } from '../utils/format';
import { CardVisual } from './CardVisual';
import { Button, Field, Modal, inputClass, useToast, cx } from './ui';

/** List one of your own cards on the marketplace. */
export function SellCardModal({
  open,
  onClose,
  preselectedUid,
}: {
  open: boolean;
  onClose: () => void;
  preselectedUid?: string;
}) {
  const { state } = useGame();
  const { push } = useToast();
  const [uid, setUid] = useState(preselectedUid ?? '');
  const [price, setPrice] = useState('');
  const [search, setSearch] = useState('');
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const committed = useMemo(() => committedCardUids(state), [state]);

  useEffect(() => {
    if (!open) return;
    setUid(preselectedUid ?? '');
    setSearch('');
    setPrice('');
  }, [open, preselectedUid]);

  const selected = state.collection.find((c) => c.uid === uid);
  const card = selected ? CARD_BY_ID.get(selected.cardId) : undefined;
  const suggested = card ? priceOf(card, ctx) : 0;

  useEffect(() => {
    if (card && !price) setPrice(String(suggested));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id]);

  const candidates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.collection
      .filter((c) => !committed.has(c.uid))
      .map((c) => ({ owned: c, card: CARD_BY_ID.get(c.cardId) }))
      .filter((row): row is { owned: typeof state.collection[number]; card: NonNullable<ReturnType<typeof CARD_BY_ID.get>> } => Boolean(row.card))
      .filter((row) => !term || cardSearchText(row.card).includes(term))
      .slice(0, 40);
  }, [state.collection, committed, search]);

  const numericPrice = Number(price);
  const valid = Boolean(card) && Number.isFinite(numericPrice) && numericPrice >= 10;

  const submit = () => {
    if (!card || !selected) return;
    const result = gameStore.listCard(selected.uid, numericPrice);
    if (!result.ok) {
      push({ tone: 'error', title: 'Mise en vente impossible', description: result.error });
      return;
    }
    push({
      tone: 'success',
      title: 'Carte mise en vente',
      description: `${card.name} est proposée à ${formatCredits(numericPrice)}.`,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mettre une carte en vente"
      size="lg"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] text-muted">
            {card ? (
              <>
                Commission {SALE_FEE_PERCENT} % · vous recevrez{' '}
                <span className="num text-white">{formatCredits(netProceeds(numericPrice))}</span>
              </>
            ) : (
              'Sélectionnez une carte dans votre collection.'
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>Annuler</Button>
            <Button variant="primary" onClick={submit} disabled={!valid}>
              <Tag className="h-4 w-4" /> Publier l'annonce
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
        <div>
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer vos cartes…"
              className={cx(inputClass, 'pl-9')}
              aria-label="Filtrer les cartes disponibles"
            />
          </div>
          {candidates.length === 0 ? (
            <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-[12px] text-muted">
              Aucune carte disponible. Les cartes déjà en vente, en enchère ou engagées dans un échange ne peuvent pas être
              proposées.
            </p>
          ) : (
            <div className="grid max-h-[320px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {candidates.map(({ owned, card: item }) => (
                <button
                  key={owned.uid}
                  onClick={() => {
                    setUid(owned.uid);
                    setPrice(String(priceOf(item, ctx)));
                  }}
                  className={cx(
                    'focus-ring rounded-lg text-left transition',
                    uid === owned.uid ? 'ring-2 ring-racing' : 'hover:-translate-y-0.5',
                  )}
                  aria-label={`Choisir ${item.name}`}
                >
                  <CardVisual card={item} size="xs" interactive={false} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {card ? (
            <>
              <CardVisual card={card} size="sm" price={suggested} interactive={false} />
              <div>
                <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Prix conseillé</p>
                <p className="num mt-0.5 text-[13px]" style={{ color: RARITIES[card.rarity].color }}>{formatCredits(suggested)}</p>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {[-10, 0, 10].map((delta) => (
                    <button
                      key={delta}
                      onClick={() => setPrice(String(Math.max(10, Math.round(suggested * (1 + delta / 100)))))}
                      className="focus-ring rounded border border-white/10 py-1 font-mono text-[9px] text-muted transition hover:border-white/25 hover:text-white"
                    >
                      {delta > 0 ? `+${delta}%` : delta < 0 ? `${delta}%` : 'Conseillé'}
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Prix de vente (F1C)">
                <input
                  type="number"
                  min={10}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={inputClass}
                  aria-label="Prix de vente"
                />
              </Field>
              <div className="rounded-lg border border-white/[0.06] bg-black/25 p-2.5 text-[10.5px] leading-relaxed text-muted">
                <div className="flex justify-between">
                  <span>Prix affiché</span>
                  <span className="num text-white">{valid ? formatCredits(numericPrice) : '—'}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span>Commission ({SALE_FEE_PERCENT} %)</span>
                  <span className="num">−{valid ? formatCredits(feeFor(numericPrice)) : '—'}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-white/[0.06] pt-1">
                  <span>Net vendeur</span>
                  <span className="num text-[#86e79e]">{valid ? formatCredits(numericPrice - feeFor(numericPrice)) : '—'}</span>
                </div>
              </div>
              <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-[#5f6774]">
                <CreditIcon className="mt-0.5 h-3 w-3 shrink-0" /> L'annonce reste active 7 jours. Vous pouvez l'annuler tant
                qu'elle n'est pas vendue.
              </p>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-white/[0.08] p-4 text-center text-[11px] text-[#6f7887]">
              Sélectionnez une carte pour voir le prix conseillé.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
