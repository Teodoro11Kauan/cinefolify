import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { GOOGLE_AUTH_ENABLED, useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { emailSchema, validationError } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { AuthLayout, Divider, GoogleIcon } from '@/components/AuthLayout';
import { Button, Field, Input } from '@/components/ui';

export default function LoginPage() {
  const { signIn, signInWithGoogle, resendConfirmation } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<{ message: string; unconfirmed?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const emailError = validationError(emailSchema, email);
    if (emailError) return setError({ message: emailError });
    if (!password) return setError({ message: 'Digite sua senha.' });
    setError(null);
    setLoading(true);
    const { error: err } = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);
    // Deu certo: a rota pública redireciona sozinha quando a sessão chega
    if (err) {
      const code = (err as { code?: string }).code;
      setError({ message: authErrorMessage(err), unconfirmed: code === 'email_not_confirmed' || /not confirmed/i.test(err.message) });
    }
  };

  const google = async () => {
    setGoogleLoading(true);
    const { error: err } = await signInWithGoogle();
    // Sem erro o navegador já foi para o Google
    if (err) {
      setGoogleLoading(false);
      setError({ message: authErrorMessage(err) });
    }
  };

  const resend = async () => {
    const { error: err } = await resendConfirmation(email.trim().toLowerCase());
    if (err) toast({ type: 'error', title: 'Não deu para reenviar', description: authErrorMessage(err) });
    else toast({ type: 'success', title: 'Email reenviado', description: 'Confira a caixa de entrada e o spam.' });
  };

  return (
    <AuthLayout
      title="Que bom te ver de novo"
      subtitle="Entre para continuar de onde parou."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/register" className="link font-medium">
            Criar conta
          </Link>
        </>
      }
    >
      {GOOGLE_AUTH_ENABLED && (
        <>
          <Button variant="secondary" size="lg" className="w-full" onClick={google} loading={googleLoading} icon={<GoogleIcon />}>
            Entrar com Google
          </Button>
          <Divider>ou com email</Divider>
        </>
      )}

      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="login-email">
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            autoFocus
          />
        </Field>
        <Field
          label="Senha"
          htmlFor="login-password"
          aside={
            <Link to="/forgot" className="link text-caption">
              Esqueci a senha
            </Link>
          }
        >
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
              className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:bg-subtle hover:text-fg"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        {error && (
          <div role="alert" className="rounded-xl border border-error/40 bg-error-light px-4 py-3 text-body-sm text-fg">
            {error.message}
            {error.unconfirmed && (
              <button type="button" onClick={resend} className="ml-1 font-semibold underline underline-offset-4">
                Reenviar confirmação
              </button>
            )}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
    </AuthLayout>
  );
}
