import { Link } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';
import { btnClass } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-[#8b93a1]">
        <SearchX className="h-7 w-7" />
      </div>
      <p className="eyebrow mt-5">Erreur 404</p>
      <h1 className="display mt-2 text-[28px] uppercase text-white">Hors piste</h1>
      <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
        Cette page ou cette carte n'existe pas dans le catalogue. Revenez au garage pour reprendre la collection.
      </p>
      <Link to="/" className={`${btnClass('primary', 'md')} mt-6`}>
        <ArrowLeft className="h-4 w-4" /> Retour au dashboard
      </Link>
    </div>
  );
}
