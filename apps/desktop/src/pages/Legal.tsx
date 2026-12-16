import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LEGAL_TITLES, isLegalDoc, legalText } from '@cinefolify/core/utils';
import { Markdown } from '@/components/Markdown';
import { Logotype } from '@/components/media';
import NotFoundPage from '@/pages/NotFound';

/** Política de privacidade e termos: abrem com ou sem login (são linkados no cadastro). */
export default function LegalPage() {
  const { doc } = useParams();
  const navigate = useNavigate();
  if (!isLegalDoc(doc)) return <NotFoundPage message="Esse documento não existe." />;

  const other = doc === 'privacidade' ? 'termos' : 'privacidade';
  return (
    <div className="min-h-screen bg-bg">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 pt-8">
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="btn-ghost h-10 px-3 text-body-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Voltar
        </button>
        <Link to="/" aria-label="Cinefolify, início">
          <Logotype className="w-28" />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-6 pb-24 pt-10">
        <h1 className="font-display text-display-md font-bold text-fg">{LEGAL_TITLES[doc]}</h1>
        <Markdown source={legalText(doc)} className="mt-8 max-w-[68ch]" />
        <p className="mt-12 border-t border-border pt-6 text-body-sm text-fg-muted">
          Veja também:{' '}
          <Link to={`/legal/${other}`} className="link font-medium">
            {LEGAL_TITLES[other]}
          </Link>
        </p>
      </main>
    </div>
  );
}
