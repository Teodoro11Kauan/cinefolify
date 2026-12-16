import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { passwordSchema, passwordStrength, validationError } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { AuthLayout, PasswordStrength } from '@/components/AuthLayout';
import { Button, Field, FullScreenLoader, Input } from '@/components/ui';

/**
 * Nova senha. O link do email cai aqui com ?code=; o supabase-js troca pela
 * sessão de recuperação ao iniciar (evento PASSWORD_RECOVERY).
 */
export default function ResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  if (loading) return <FullScreenLoader label="Validando o link" />;

  if (!session) {
    return (
      <AuthLayout title="Link expirado" subtitle="Este link já foi usado ou passou da validade. Peça outro, leva um minuto.">
        <Link to="/forgot" className="btn-primary h-12 w-full px-6 text-body-md">
          Pedir um link novo
        </Link>
      </AuthLayout>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const pwError = validationError(passwordSchema, password);
    const next = {
      password: pwError ?? undefined,
      confirm: !pwError && confirm !== password ? 'As senhas não batem.' : undefined,
    };
    if (next.password || next.confirm) return setErrors(next);
    setErrors({});
    setSaving(true);
    const { error } = await updatePassword(password);
    setSaving(false);
    if (error) return setErrors({ form: authErrorMessage(error) });
    toast({ type: 'success', title: 'Senha trocada', description: 'Use a nova senha no próximo login.' });
    navigate('/', { replace: true });
  };

  return (
    <AuthLayout title="Senha nova" subtitle="Escolha uma senha que você não usa em outro lugar.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Nova senha" htmlFor="new-password" error={errors.password}>
          <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} autoFocus />
          {password && <PasswordStrength score={passwordStrength(password)} />}
        </Field>
        <Field label="Repita a senha" htmlFor="confirm-password" error={errors.confirm}>
          <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={!!errors.confirm} />
        </Field>
        {errors.form && (
          <div role="alert" className="rounded-xl border border-error/40 bg-error-light px-4 py-3 text-body-sm text-fg">
            {errors.form}
          </div>
        )}
        <Button type="submit" size="lg" className="w-full" loading={saving}>
          Salvar senha
        </Button>
      </form>
    </AuthLayout>
  );
}
