import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { completeAuthFromUrl } from '@cinefolify/api/auth-platform';
import { authErrorMessage, parseAuthParams } from '@cinefolify/api/auth-url';
import { AuthLayout } from '@/components/AuthLayout';
import { FullScreenLoader } from '@/components/ui';

/** Volta do Google ou do link de confirmação de email. */
export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = parseAuthParams(window.location.href);
    if (params.error || params.error_description) {
      setError(authErrorMessage({ message: params.error_description || params.error, code: params.error_code }));
      return;
    }
    completeAuthFromUrl(window.location.href).then(({ error: err }) => {
      if (err) setError(authErrorMessage(err));
      // O guarda das rotas decide: onboarding (conta nova) ou feed
      else navigate('/', { replace: true });
    });
  }, [navigate]);

  if (!error) return <FullScreenLoader label="Entrando" />;

  return (
    <AuthLayout title="Não deu para entrar" subtitle={error}>
      <div className="flex flex-wrap gap-2">
        <Link to="/login" className="btn-primary h-10 px-4 text-body-sm">
          Voltar para o login
        </Link>
        <Link to="/register" className="btn-ghost h-10 px-4 text-body-sm">
          Criar conta
        </Link>
      </div>
    </AuthLayout>
  );
}
