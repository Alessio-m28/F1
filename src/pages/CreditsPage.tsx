import { PageHeader } from '../components/Layout';
import { Panel } from '../components/ui';
import { ALL_PHOTOS } from '../data/photos';
import { TEAM_LOGOS, type TeamLogo } from '../data/teamLogos';

const LOGOS = Object.values(TEAM_LOGOS).filter((logo): logo is TeamLogo & { src: string } => !!logo.src);

export default function CreditsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Crédits"
        title="Crédits photos"
        description={`${ALL_PHOTOS.length + LOGOS.length} visuels locaux, principalement issus de Wikimedia Commons. Chaque photo, logo ou tracé est crédité avec son auteur, sa licence ou sa page source lorsqu’elle est disponible.`}
      />

      <div className="stagger-in grid gap-4">
        <Panel padded={false}>
          <ul className="divide-y divide-white/[0.07]">
            {ALL_PHOTOS.map((photo) => (
              <li key={photo.src} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <img
                  src={photo.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-28 shrink-0 rounded-md border border-white/10 object-cover"
                  style={{ objectPosition: photo.position ?? 'center' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] leading-snug text-white">{photo.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {photo.author} · {photo.license}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[10px] text-[#8a8a93]">
                    <a
                      href={photo.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline transition hover:text-white"
                    >
                      Page source
                    </a>
                    <a
                      href={photo.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline transition hover:text-white"
                    >
                      Texte de la licence
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel padded={false}>
          <div className="border-b border-white/[0.07] p-4">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-white">
              Logos des écuries
            </h2>
            <p className="mt-1.5 max-w-3xl text-[11px] leading-relaxed text-muted">
              {LOGOS.length} logos ont été téléchargés depuis Wikipédia ou Wikimedia Commons, puis convertis en fichiers
              PNG locaux. Les écuries sans fichier exploitable utilisent un wordmark typographique dessiné dans la carte.
              Les logos sont des marques déposées, utilisées ici uniquement pour identifier les constructeurs.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-px bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-3">
            {LOGOS.map((logo) => (
              <li key={logo.alt} className="flex min-w-0 items-center gap-3 bg-[#0d0e12] p-3">
                <span
                  className={`flex h-11 w-20 shrink-0 items-center justify-center rounded-md border p-1.5 ${
                    logo.tone === 'dark' ? 'border-white/10 bg-black/60' : 'border-black/10 bg-[#f2f2ed]'
                  }`}
                >
                  <img src={logo.src} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] text-white">{logo.alt.replace(/^Logo /, '')}</p>
                  {logo.sourceUrl && (
                    <a
                      href={logo.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-block text-[10px] text-[#8a8a93] underline transition hover:text-white"
                    >
                      Source
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <p className="text-[10.5px] leading-relaxed text-[#7c7c85]">
          Les fichiers ont été redimensionnés à 900 px de large. Le cadrage des cartes est appliqué en CSS et ne modifie pas
          les fichiers. Lorsqu’une carte n’a pas de photo exacte, l’une de ces photographies sert de visuel d’illustration :
          la fiche de la carte le précise et indique qu’elle ne représente pas nécessairement le sujet. Les logos sont
          utilisés à titre d’identification ; ils restent la propriété de leurs écuries. F1 LEGENDS est un projet de fan non
          officiel, sans affiliation avec la FIA, la Formula One Group ou les écuries.
        </p>
      </div>
    </div>
  );
}
