import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  Download,
  HardDrive,
  Info,
  KeyRound,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
  User,
} from 'lucide-react';
import { PACKS, PACK_LIST, PACK_TIMER } from '../data/packs';
import { RARITIES } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { Badge, Button, Field, Modal, Panel, ProgressBar, Switch, inputClass, selectClass, useToast } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { friendCode } from '../services/friends';
import { usePrefs } from '../hooks/prefs';
import { gameStore } from '../services/game';
import { getStorageMode } from '../services/storage';
import { downloadFile, formatBytes, formatCredits } from '../utils/format';

export default function SettingsPage() {
  const { state } = useGame();
  const { prefs, setPrefs, resetPrefs } = usePrefs();
  const { push } = useToast();
  const [name, setName] = useState(state.playerName);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const backup = useMemo(() => gameStore.exportBackup(), [state]);
  const backupSize = useMemo(() => new Blob([backup]).size, [backup]);
  const storageMode = getStorageMode();

  const saveName = () => {
    const clean = name.trim();
    if (!clean) {
      push({ tone: 'error', title: 'Nom invalide', description: 'Choisissez un nom de collectionneur.' });
      return;
    }
    gameStore.setPlayerName(clean);
    push({ tone: 'success', title: 'Profil mis à jour', description: `Bienvenue, ${clean}.` });
  };

  const exportSave = () => {
    void gameStore.flush();
    downloadFile(`f1-legends-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`, backup);
    push({ tone: 'success', title: 'Sauvegarde exportée', description: 'Conservez ce fichier JSON en lieu sûr.' });
  };

  const importSave = async (file: File) => {
    const text = await file.text();
    const result = gameStore.importBackup(text);
    if (!result.ok) {
      push({ tone: 'error', title: 'Import impossible', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Sauvegarde importée', description: 'Votre collection a été restaurée.' });
    setName(gameStore.getSnapshot().state.playerName);
  };

  const redeemSecretCode = () => {
    const code = secretCode.trim();
    if (!code) return;
    const result = gameStore.redeemSecretCode(code);
    if (!result.ok) {
      push({ tone: 'error', title: 'Code invalide', description: result.error ?? 'Ce code ne débloque rien.' });
      return;
    }
    setSecretCode('');
    push({
      tone: 'success',
      title: 'Code secret accepté',
      description: 'Portefeuille illimité activé : ∞ F1C.',
    });
  };

  const reset = async () => {
    if (resetText !== 'EFFACER') return;
    await gameStore.reset();
    setResetOpen(false);
    setResetText('');
    setName(gameStore.getSnapshot().state.playerName);
    push({ tone: 'success', title: 'Partie réinitialisée', description: 'Une nouvelle sauvegarde a été créée.' });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Paramètres"
        title="Paramètres"
        description="Profil, préférences visuelles et gestion complète de votre sauvegarde locale."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="stagger-in min-w-0 space-y-4">
          <Panel title="Profil du collectionneur" subtitle="Affiché sur vos annonces, vos enchères et dans le Paddock">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label="Nom de collectionneur">
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} className={inputClass} />
                </Field>
              </div>
              <Button variant="primary" onClick={saveName} disabled={name.trim() === state.playerName}>
                <Save className="h-4 w-4" /> Enregistrer
              </Button>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <InfoTile icon={<User className="h-3.5 w-3.5" />} label="Identifiant joueur" value={friendCode(state.playerId, state.createdAt)} />
              <InfoTile icon={<Database className="h-3.5 w-3.5" />} label="Sauvegarde" value={storageMode === 'localstorage' ? 'localStorage (secours)' : 'IndexedDB'} />
              <InfoTile icon={<HardDrive className="h-3.5 w-3.5" />} label="Taille du save" value={formatBytes(backupSize)} />
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#5f6774]">
              Aucun compte n'est nécessaire. Ce nom reste sur cet appareil, sauf dans le Paddock où il est partagé avec
              les autres joueurs connectés au salon. Le reste de la sauvegarde ne quitte jamais le navigateur.
            </p>
          </Panel>

          <Panel title="Code secret" subtitle="Un code caché peut débloquer un avantage">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label="Code" hint="Saisissez le code puis validez.">
                  <input
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        redeemSecretCode();
                      }
                    }}
                    maxLength={32}
                    className={inputClass}
                    placeholder="••••"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Code secret"
                  />
                </Field>
              </div>
              <Button variant="primary" onClick={redeemSecretCode} disabled={!secretCode.trim()}>
                <KeyRound className="h-4 w-4" /> Valider
              </Button>
            </div>
            {state.infiniteCredits ? (
              <p className="mt-3 flex items-center gap-2 text-[11px] text-[#ffcc4d]">
                <span className="font-mono text-[14px] leading-none">∞</span>
                Portefeuille illimité actif. Vos achats ne videront jamais votre solde.
              </p>
            ) : (
              <p className="mt-3 text-[10.5px] leading-relaxed text-[#5f6774]">
                Les codes sont propres à cet appareil et ne sont pas synchronisés.
              </p>
            )}
          </Panel>

          <Panel title="Préférences d'affichage" subtitle="Stockées dans localStorage">
            <div className="space-y-4">
              <PrefRow
                title="Réduire les animations"
                description="Désactive les effets animés et les particules décoratives. Recommandé si vous êtes sensible au mouvement."
              >
                <Switch checked={prefs.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} label="Réduire les animations" />
              </PrefRow>

              <PrefRow
                title="Réduire les particules"
                description="Conserve les reflets et les transitions, mais supprime la poussière lumineuse, les confettis et les gerbes de particules."
              >
                <Switch checked={prefs.reduceParticles} onChange={(v) => setPrefs({ reduceParticles: v })} label="Réduire les particules" />
              </PrefRow>

              <PrefRow
                title="Désactiver les flashs"
                description="Supprime les éclairs plein écran et les pics de luminosité lors des révélations et des récompenses."
              >
                <Switch checked={prefs.reduceFlash} onChange={(v) => setPrefs({ reduceFlash: v })} label="Désactiver les flashs" />
              </PrefRow>

              <PrefRow
                title="Réduire les mouvements de caméra"
                description="Désactive l’inclinaison 3D des cartes, les parallaxes et les zooms de révélation, sans toucher aux couleurs."
              >
                <Switch checked={prefs.reduceCamera} onChange={(v) => setPrefs({ reduceCamera: v })} label="Réduire les mouvements de caméra" />
              </PrefRow>

              <PrefRow title="Intensité du filtre de rareté" description="Force du filtre coloré sur les raretés Légendaire, Mythique et Iconique.">
                <div className="w-40">
                  <input
                    type="range"
                    min={0.3}
                    max={1.3}
                    step={0.1}
                    value={prefs.holoIntensity}
                    onChange={(e) => setPrefs({ holoIntensity: Number(e.target.value) })}
                    className="w-full"
                    aria-label="Intensité du filtre de rareté"
                  />
                  <p className="mt-1 text-right font-mono text-[9px] text-[#6f7887]">{Math.round(prefs.holoIntensity * 100)} %</p>
                </div>
              </PrefRow>

              <PrefRow title="Confirmer les achats" description="Demande une validation avant tout achat sur le marché.">
                <Switch checked={prefs.confirmPurchases} onChange={(v) => setPrefs({ confirmPurchases: v })} label="Confirmer les achats" />
              </PrefRow>

              <PrefRow title="Afficher les valeurs" description="Affiche la valeur estimée en F1C sur les cartes.">
                <Switch checked={prefs.showValues} onChange={(v) => setPrefs({ showValues: v })} label="Afficher les valeurs" />
              </PrefRow>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Tri par défaut de la collection">
                  <select value={prefs.defaultSort} onChange={(e) => setPrefs({ defaultSort: e.target.value as typeof prefs.defaultSort })} className={selectClass}>
                    <option value="rarity">Rareté ↓</option>
                    <option value="recent">Plus récentes</option>
                    <option value="value-desc">Valeur décroissante</option>
                    <option value="value-asc">Valeur croissante</option>
                    <option value="name">A–Z</option>
                  </select>
                </Field>
                <Field label="Vue par défaut">
                  <select value={prefs.collectionView} onChange={(e) => setPrefs({ collectionView: e.target.value as typeof prefs.collectionView })} className={selectClass}>
                    <option value="grid">Collection</option>
                    <option value="album">Album</option>
                  </select>
                </Field>
              </div>

              <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={() => { resetPrefs(); push({ tone: 'info', title: 'Préférences réinitialisées' }); }}>
                  Réinitialiser les préférences
                </Button>
              </div>
            </div>
          </Panel>

          <Panel title="Sauvegarde locale" subtitle="Export, import et réinitialisation">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <Button variant="secondary" onClick={exportSave}>
                <Download className="h-4 w-4" /> Exporter (JSON)
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> Importer
              </Button>
              <Button variant="danger" onClick={() => setResetOpen(true)}>
                <RotateCcw className="h-4 w-4" /> Réinitialiser
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void importSave(file);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="mt-4 rounded-lg border border-white/[0.07] bg-black/25 p-3">
              <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#c3c9d6]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffcc4d]" />
                <span>
                  <strong className="text-white">Le stockage local ne synchronise pas vos données entre appareils.</strong>{' '}
                  Votre collection vit dans ce navigateur, sur cet ordinateur. Elle survit à la fermeture du navigateur et au
                  redémarrage, mais vider les données du site ou changer d'appareil la supprime. Utilisez l'export JSON pour
                  transférer votre progression.
                </span>
              </p>
              <div className="mt-2 grid gap-1 text-[10.5px] text-[#8b93a1] sm:grid-cols-2">
                <span>Cartes : <span className="num text-white">{state.collection.length}</span></span>
                <span>Transactions : <span className="num text-white">{state.marketTrades.length}</span></span>
                <span>Boosters ouverts : <span className="num text-white">{state.stats.packsOpened}</span></span>
                <span>Annonces : <span className="num text-white">{state.listings.length}</span></span>
              </div>
            </div>
          </Panel>

          <Panel title="Règles des boosters" subtitle="Timer, plafond et probabilités">
            <div className="grid gap-2 sm:grid-cols-4">
              <InfoTile icon={<Check className="h-3.5 w-3.5" />} label="Intervalle" value="1 / 5 minutes" />
              <InfoTile icon={<Check className="h-3.5 w-3.5" />} label="Réserve" value={`${PACK_TIMER.maxAvailable} max`} />
              <InfoTile icon={<Check className="h-3.5 w-3.5" />} label="Type" value={`${PACK_LIST.length} boosters`} />
              <InfoTile icon={<Check className="h-3.5 w-3.5" />} label="ULTRA" value={formatCredits(PACKS.ultra.price)} />
            </div>
            <div className="mt-4 overflow-hidden rounded-lg border border-white/[0.07]">
              <table className="w-full text-[10.5px]">
                <thead>
                  <tr className="bg-white/[0.03] font-mono text-[8.5px] uppercase tracking-wider text-[#6f7887]">
                    <th className="px-2.5 py-2 text-left font-normal">Série</th>
                    <th className="px-2.5 py-2 text-right font-normal">Cartes</th>
                    <th className="px-2.5 py-2 text-left font-normal">Garantie</th>
                    <th className="px-2.5 py-2 text-right font-normal">Chance Mythique+</th>
                  </tr>
                </thead>
                <tbody>
                  {PACK_LIST.map((pack) => (
                    <tr key={pack.id} className="border-t border-white/[0.04]">
                      <td className="px-2.5 py-1.5 text-[#c3c9d6]">{pack.name}</td>
                      <td className="num px-2.5 py-1.5 text-right text-white">{pack.cards}</td>
                      <td className="px-2.5 py-1.5 font-mono text-[9px]" style={{ color: pack.guaranteed ? RARITIES[pack.guaranteed].color : '#6f7887' }}>
                        {pack.guaranteed ? RARITIES[pack.guaranteed].label : '—'}
                      </td>
                      <td className="num px-2.5 py-1.5 text-right text-white">
                        {(pack.odds.mythic + pack.odds.iconic).toFixed(2)} %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[10px] text-[#5f6774]">
              Les probabilités complètes sont visibles sur le booster dans Boosters et configurables dans{' '}
              <code className="text-white/60">src/data/packs.ts</code>.
            </p>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Contenu de la sauvegarde">
            <div className="space-y-2.5">
              <SaveRow label="Collection" value={`${state.collection.length} cartes`} />
              <SaveRow label="Portefeuille" value={formatCredits(state.credits)} />
              <SaveRow label="Boosters" value={`${state.packs.available} / ${PACK_TIMER.maxAvailable}`} />
              <SaveRow label="Historique d'ouvertures" value={`${state.openedPacks.length} boosters`} />
              <SaveRow label="Favoris" value={`${state.collection.filter((c) => c.favorite).length}`} />
              <SaveRow label="Échanges" value={`${state.trades.length}`} />
              <SaveRow label="Amis" value={`${state.friends.length}`} />
              <SaveRow label="Enchères" value={`${state.auctions.length}`} />
              <SaveRow label="Collectionneurs" value={`${state.collectors.length}`} />
            </div>
          </Panel>

          <Panel title="Stockage" subtitle="Sur cet appareil uniquement">
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-[#6f7887]">
              <span>Utilisation</span>
              <span>{formatBytes(backupSize)}</span>
            </div>
            <ProgressBar value={Math.min(1, backupSize / (5 * 1024 * 1024))} tone="silver" />
            <div className="mt-3 flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-[#86e79e]" />
              <p className="text-[10.5px] text-muted">
                {storageMode === 'localstorage'
                  ? 'IndexedDB indisponible : repli sur localStorage.'
                  : 'Données conservées dans IndexedDB, préférences dans localStorage.'}
              </p>
            </div>
            <Badge tone="green" className="mt-3">Jeu local · salon P2P optionnel</Badge>
          </Panel>

          <Panel title="Sources & crédits" subtitle="Transparence">
            <div className="space-y-2 text-[10.5px] leading-relaxed text-muted">
              <p>
                Palmarès, écuries, circuits et livrées compilés à partir des archives publiques du championnat du monde de
                Formule 1 (1950–2025).
              </p>
              <p>
                Les statistiques sont fournies à titre informatif et peuvent contenir des arrondis sur les périodes
                anciennes. Lorsqu'un logo est disponible, il provient de Wikipédia / Wikimedia Commons et sert uniquement
                à identifier le constructeur ; les autres écuries reçoivent un wordmark typographique. Les autres visuels
                sont des photographies créditées ou des illustrations originales.
              </p>
              <p className="text-[10px] text-[#5f6774]">
                Projet de fan non officiel, sans affiliation avec la FIA, la Formula One Group ou les écuries citées.
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => { setResetOpen(false); setResetText(''); }}
        title="Réinitialiser la partie"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setResetOpen(false); setResetText(''); }}>Annuler</Button>
            <Button variant="danger" onClick={reset} disabled={resetText !== 'EFFACER'}>
              <AlertTriangle className="h-4 w-4" /> Tout effacer
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-[12px] leading-relaxed text-muted">
          <p>
            Cette action supprime la collection, le portefeuille, les boosters accumulés, l'historique du marché, vos
            annonces et vos échanges. Elle est irréversible.
          </p>
          <p className="text-[11px] text-[#ffb4ad]">
            Exportez votre sauvegarde avant de continuer si vous souhaitez pouvoir la restaurer.
          </p>
          <Field label="Tapez EFFACER pour confirmer">
            <input value={resetText} onChange={(e) => setResetText(e.target.value)} className={inputClass} placeholder="EFFACER" autoComplete="off" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

function PrefRow({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.05] pb-3 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[12px] font-medium text-white">{title}</p>
        <p className="mt-0.5 max-w-md text-[11px] leading-relaxed text-[#6f7887]">{description}</p>
      </div>
      <div className="shrink-0 pt-0.5">{children}</div>
    </div>
  );
}

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
      <div className="flex items-center gap-1.5 text-[#6f7887]">
        {icon}
        <span className="font-mono text-[8px] uppercase tracking-[0.12em]">{label}</span>
      </div>
      <p className="mt-1 truncate text-[11.5px] text-white" title={value}>{value}</p>
    </div>
  );
}

function SaveRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[#8b93a1]">{label}</span>
      <span className="num text-white">{value}</span>
    </div>
  );
}
