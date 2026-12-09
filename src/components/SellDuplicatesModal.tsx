import { useEffect, useMemo, useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { RARITIES } from '../data/rarities';
import { useGame } from '../hooks/useGame';
import { CreditIcon } from './CreditIcon';
import { duplicateSaleGroups } from '../services/collection';
import { buildMarketContext, DUPLICATE_BUYBACK_RATE } from '../services/economy';
import { gameStore } from '../services/game';
import { formatCredits, formatNumber } from '../utils/format';
import { CardVisual } from './CardVisual';
import { Badge, Button, Modal, useToast, cx } from './ui';

/** Bulk instant sale of spare copies, without touching the player's keepers. */
export function SellDuplicatesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useGame();
  const { push } = useToast();
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const groups = useMemo(() => duplicateSaleGroups(state, ctx), [state, ctx]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setSelected(groups.map((group) => group.card.id));
    // Selection is reset once per opening, not when a world tick refreshes prices.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedSet = new Set(selected);
  const chosen = groups.filter((group) => selectedSet.has(group.card.id));
  const chosenCount = chosen.reduce((total, group) => total + group.sellable, 0);
  const chosenCredits = chosen.reduce((total, group) => total + group.total, 0);
  const allSelected = groups.length > 0 && chosen.length === groups.length;

  const toggleAll = () => setSelected(allSelected ? [] : groups.map((group) => group.card.id));
  const toggleGroup = (cardId: string) => {
    setSelected((previous) =>
      previous.includes(cardId) ? previous.filter((id) => id !== cardId) : [...previous, cardId],
    );
  };

  const sell = () => {
    if (chosen.length === 0) return;
    const result = gameStore.sellDuplicateCards(chosen.map((group) => group.card.id));
    if (!result.ok || !result.data) {
      push({ tone: 'error', title: 'Vente impossible', description: result.error });
      return;
    }
    push({
      tone: 'success',
      title: 'Doublons vendus',
      description: `${formatNumber(result.data.sold)} carte${result.data.sold > 1 ? 's' : ''} pour ${formatCredits(result.data.credits)}. Un exemplaire de chaque carte est conservé.`,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <CreditIcon className="h-4 w-4" />
          Vendre les doublons
        </span>
      }
      size="lg"
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11.5px] text-muted">
              <span className="num text-white">{formatNumber(chosenCount)}</span> doublon
              {chosenCount > 1 ? 's' : ''} sélectionné{chosenCount > 1 ? 's' : ''}
            </p>
            <p className="num text-[16px] font-semibold text-[#86e79e]">+{formatCredits(chosenCredits)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} className="flex-1 sm:flex-none">
              Annuler
            </Button>
            <Button variant="primary" onClick={sell} disabled={chosenCount === 0} className="flex-1 sm:flex-none">
              <CreditIcon className="h-4 w-4" />
              <span className="sm:hidden">Vendre</span>
              <span className="hidden whitespace-nowrap sm:inline">Vendre · {formatCredits(chosenCredits)}</span>
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#47d16c]/20 bg-[#47d16c]/[0.055] p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#86e79e]" />
          <div>
            <p className="text-[12px] font-medium text-white">Vente express, collection intacte</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#8b93a1]">
              Un exemplaire libre de chaque carte reste toujours dans votre collection. Les favoris, les annonces, les
              enchères et les échanges en cours ne sont jamais touchés.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="green">Rachat immédiat</Badge>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#6f7887]">
              {Math.round(DUPLICATE_BUYBACK_RATE * 100)} % de la cote · sans frais
            </span>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            disabled={groups.length === 0}
            className="focus-ring font-mono text-[9px] uppercase tracking-[0.12em] text-[#8b93a1] underline-offset-2 transition hover:text-white hover:underline disabled:opacity-40"
          >
            {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
          </button>
        </div>

        {groups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.09] p-6 text-center">
            <CreditIcon className="mx-auto h-5 w-5 opacity-25" />
            <p className="mt-2 text-[12.5px] font-medium text-white">Aucun doublon vendable</p>
            <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-[#6f7887]">
              Ouvrez d’autres boosters pour obtenir des exemplaires supplémentaires. Les favoris et les cartes engagées
              restent protégés.
            </p>
          </div>
        ) : (
          <div className="max-h-[42dvh] space-y-2 overflow-y-auto pr-1">
            {groups.map((group) => {
              const checked = selectedSet.has(group.card.id);
              const rarity = RARITIES[group.card.rarity];
              return (
                <label
                  key={group.card.id}
                  className={cx(
                    'flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition focus-within:border-[#47d16c]/50 focus-within:ring-1 focus-within:ring-[#47d16c]/30',
                    checked
                      ? 'border-[#47d16c]/35 bg-[#47d16c]/[0.055]'
                      : 'border-white/[0.07] bg-white/[0.018] hover:border-white/15',
                  )}
                >
                  <span
                    className={cx(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded border transition',
                      checked ? 'border-[#47d16c] bg-[#47d16c] text-[#04130a]' : 'border-white/20 text-transparent',
                    )}
                    aria-hidden
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleGroup(group.card.id)}
                    className="sr-only"
                    aria-label={`Vendre ${group.sellable} doublon${group.sellable > 1 ? 's' : ''} de ${group.card.name}`}
                  />
                  <div className="w-9 shrink-0 overflow-hidden rounded">
                    <CardVisual card={group.card} size="xs" interactive={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-white">{group.card.name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-[#7f8794]">
                      <span style={{ color: rarity.color }}>{rarity.label}</span>
                      <span> · </span>
                      <span className="num text-white/75">{group.sellable}/{group.owned}</span>
                      <span className="hidden sm:inline"> vendables</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[12px] font-semibold text-[#86e79e]">+{formatCredits(group.total)}</p>
                    <p className="num mt-0.5 hidden text-[9px] text-[#6f7887] sm:block">{formatCredits(group.unitPrice)} / carte</p>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <p className="text-[10px] leading-relaxed text-[#5f6774]">
          La vente est immédiate et créditée sur votre portefeuille. Pour obtenir le prix du marché, utilisez plutôt une
          annonce sur la page Marché.
        </p>
      </div>
    </Modal>
  );
}
