import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { emailSchema, validationError } from '@cinefolify/core/utils';
import { AuthLayout } from '@/components/AuthLayout';
import { Button, Field, Input } from '@/components/ui';

export default function ForgotPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validationError(emailSchema, email);
    if (err) return setError(err);
    setError(null);
    setLoading(true);
    const { error: resetError } = await resetPassword(email.trim().toLowerCase());
    setLoading(false);
    if (resetError) return setError(authErrorMessage(resetError));
    setSent(true);
  };

  return (
    <AuthLayout
      title="Trocar a senha"
      subtitle="Diga o email da sua conta e mandamos um link para criar uma senha nova."
      footer={
        <Link to="/login" className="link font-medium">
          Voltar para o login
        </Link>
      }
    >
      {sent ? (
        <div role="status" className="flex items-start gap-4 rounded-2xl border border-border bg-bg-elevated p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MailCheck className="h-5 w-5" />
          </span>
          <div className="text-body-sm text-fg-muted">
            <p className="font-medium text-fg">Se existir uma conta com esse email, o link chega em instantes.</p>
            <p className="mt-1">Ele vale por pouco tempo. Não achou? Olhe o spam.</p>
            <button type="button" onClick={() => setSent(false)} className="mt-3 font-medium text-fg underline underline-offset-4">
              Usar outro email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <Field label="Email" htmlFor="forgot-email" error={error}>
            <Input id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!error} autoFocus />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Enviar link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
