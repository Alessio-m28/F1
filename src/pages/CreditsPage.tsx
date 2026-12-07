import { PageHeader } from '../components/Layout';
import { Panel } from '../components/ui';
import { ALL_PHOTOS } from '../data/photos';

export default function CreditsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Crédits"
        title="Crédits photos"
        description={`${ALL_PHOTOS.length} images locales, principalement issues de Wikimedia Commons. Chaque photo ou tracé est crédité avec son auteur, sa licence et sa page source.`}
      />

      <div className="grid gap-4">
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

        <p className="text-[10.5px] leading-relaxed text-[#7c7c85]">
          Les fichiers ont été redimensionnés à 900 px de large. Le cadrage des cartes est appliqué en CSS et ne modifie pas
          les fichiers. Lorsqu’une carte n’a pas de photo exacte, l’une de ces photographies sert de visuel d’illustration :
          la fiche de la carte le précise et indique qu’elle ne représente pas nécessairement le sujet. Aucun logo n’a été
          ajouté. F1 LEGENDS est un projet de fan non officiel, sans affiliation avec la FIA, la Formula One Group ou les
          écuries.
        </p>
      </div>
    </div>
  );
}
