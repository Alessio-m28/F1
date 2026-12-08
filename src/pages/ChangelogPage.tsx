import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Gauge, Sparkles, Wrench } from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { Badge, Panel, btnClass, cx } from '../components/ui';
import { APP_VERSION, CHANGELOG, type ChangeKind } from '../data/changelog';

const KIND_META: Record<
  ChangeKind,
  { label: string; icon: typeof Sparkles; color: string; dot: string; surface: string }
> = {
  new: {
    label: 'Nouveautés',
    icon: Sparkles,
    color: 'text-[#ff8b82]',
    dot: 'bg-[#e10600]',
    surface: 'border-[#e10600]/15 bg-[#e10600]/[0.035]',
  },
  improved: {
    label: 'Améliorations',
    icon: Gauge,
    color: 'text-[#8dbcff]',
    dot: 'bg-[#3d8bff]',
    surface: 'border-[#3d8bff]/15 bg-[#3d8bff]/[0.035]',
  },
  fixed: {
    label: 'Corrections',
    icon: Wrench,
    color: 'text-[#86e79e]',
    dot: 'bg-[#47d16c]',
    surface: 'border-[#47d16c]/15 bg-[#47d16c]/[0.035]',
  },
};

const DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const formatDate = (iso: string) => DATE_FORMAT.format(new Date(`${iso}T12:00:00`));

export default function ChangelogPage() {
  const latest = CHANGELOG[0];

  return (
    <div>
      <PageHeader
        eyebrow="Nouveautés"
        title="Journal des versions"
        description="Toutes les évolutions de F1 LEGENDS, version par version. Les changements de gameplay, les améliorations et les corrections réunis au même endroit."
        actions={
          <Link to="/" className={btnClass('secondary', 'sm')}>
            Retour au jeu <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <section className="glass relative overflow-hidden rounded-xl p-5 sm:p-6">
        <span
          className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-racing/[0.11] blur-3xl"
          aria-hidden
        />
        <span
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-racing/60 to-transparent"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Version actuelle</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="display text-[38px] leading-none text-white">v{APP_VERSION}</p>
              <Badge tone="green">À jour</Badge>
            </div>
            <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">{latest.summary}</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[9px] uppercase tracking-[0.13em] text-[#6f7887]">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3 w-3" /> {formatDate(latest.date)}
            </span>
            <span>{CHANGELOG.length} versions documentées</span>
          </div>
        </div>
      </section>

      <div className="mt-5 space-y-4">
        {CHANGELOG.map((entry, index) => {
          const current = entry.version === APP_VERSION;
          return (
            <article
              key={entry.version}
              className="relative grid gap-3 lg:grid-cols-[170px_minmax(0,1fr)] lg:items-start lg:gap-5"
            >
              <div className="flex flex-wrap items-center gap-2 pt-1 lg:sticky lg:top-[5.25rem] lg:flex-col lg:items-start lg:pt-5">
                <span className={cx('display text-[26px] leading-none', current ? 'text-white' : 'text-white/55')}>
                  v{entry.version}
                </span>
                {current && <Badge tone="green">Actuelle</Badge>}
                <time
                  dateTime={entry.date}
                  className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.13em] text-[#6f7887]"
                >
                  <CalendarDays className="h-3 w-3" /> {formatDate(entry.date)}
                </time>
              </div>

              <Panel padded={false} className={cx('overflow-hidden', current && 'border-racing/25')}>
                {current && <div className="h-[2px] bg-gradient-to-r from-racing via-[#ff684d] to-transparent" />}
                <div className="border-b border-white/[0.06] p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="display text-[19px] uppercase leading-tight tracking-[0.01em] text-white sm:text-[21px]">
                        {entry.title}
                      </h2>
                      <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">{entry.summary}</p>
                    </div>
                    {index === 0 && (
                      <span className="shrink-0 rounded border border-[#47d16c]/30 bg-[#47d16c]/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-[#86e79e]">
                        Dernière
                      </span>
                    )}
                  </div>
                </div>

                <div className="stagger-in grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                  {entry.groups.map((group) => {
                    const meta = KIND_META[group.kind];
                    const Icon = meta.icon;
                    return (
                      <div
                        key={group.kind}
                        className={cx(
                          'rounded-lg border p-3',
                          meta.surface,
                          (entry.groups.length === 1 || group.kind === 'new') && 'sm:col-span-2',
                        )}
                      >
                        <p className={cx('flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.13em]', meta.color)}>
                          <Icon className="h-3 w-3" /> {meta.label}
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {group.items.map((item) => (
                            <li key={item} className="flex gap-2 text-[11.5px] leading-relaxed text-[#b9c0cb]">
                              <span className={cx('mt-[7px] h-1 w-1 shrink-0 rounded-full', meta.dot)} aria-hidden />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </article>
          );
        })}
      </div>

      <p className="mt-5 flex items-start gap-2 text-[10.5px] leading-relaxed text-[#5f6774]">
        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#ffcc4d]" />
        Le journal est mis à jour à chaque version. Les sauvegardes existantes restent compatibles avec les mises à jour du jeu.
      </p>
    </div>
  );
}
