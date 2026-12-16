import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Eye, EyeOff, Loader2, MailCheck, X } from 'lucide-react';
import { GOOGLE_AUTH_ENABLED, useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { useDebounce, useUsernameAvailability } from '@cinefolify/core/hooks';
import { emailSchema, passwordSchema, passwordStrength, suggestUsername, usernameSchema, validationError } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { AuthLayout, Divider, GoogleIcon, PasswordStrength } from '@/components/AuthLayout';
import { Button, Field, Input } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';

type Errors = Partial<Record<'username' | 'email' | 'password' | 'form', string>>;

export default function RegisterPage() {
  const { signUp, signInWithGoogle, resendConfirmation } = useAuth();
  const { toast } = useToast();
  const { reduced } = useMotionPresets();
  const [username, setUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const debounced = useDebounce(username, 450);
  const availability = useUsernameAvailability(debounced, null);
  const strength = passwordStrength(password);

  // Sugere o username a partir do email enquanto a pessoa não mexeu nele
  const onEmail = (value: string) => {
    setEmail(value);
    if (!usernameTouched && value.includes('@')) setUsername(suggestUsername(value));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {
      username: validationError(usernameSchema, username) ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : undefined),
      email: validationError(emailSchema, email) ?? undefined,
      password: validationError(passwordSchema, password) ?? undefined,
    };
    if (next.username || next.email || next.password) return setErrors(next);
    setErrors({});
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const { error, needsConfirmation } = await signUp(cleanEmail, password, username.trim().toLowerCase());
    setLoading(false);
    if (error) return setErrors({ form: authErrorMessage(error) });
    // Sem confirmação de email a sessão chega e a rota leva ao onboarding
    if (needsConfirmation) setSentTo(cleanEmail);
  };

  const google = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      setErrors({ form: authErrorMessage(error) });
    }
  };

  const resend = async () => {
    if (!sentTo) return;
    const { error } = await resendConfirmation(sentTo);
    if (error) toast({ type: 'error', title: 'Não deu para reenviar', description: authErrorMessage(error) });
    else toast({ type: 'success', title: 'Enviamos de novo', description: 'Pode levar um minutinho.' });
  };

  if (sentTo) {
    return (
      <AuthLayout title="Confirme seu email" subtitle={<>Mandamos um link para <strong className="text-fg">{sentTo}</strong>. Abra o email e toque no link para ativar a conta.</>}>
        <motion.div
          initial={reduced ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springs.snappy}
          className="flex items-start gap-4 rounded-2xl border border-border bg-bg-elevated p-5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MailCheck className="h-5 w-5" />
          </span>
          <div className="space-y-3 text-body-sm text-fg-muted">
            <p>Não chegou? Olhe o spam ou peça outro envio.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={resend}>
                Reenviar email
              </Button>
              <Link to="/login" className="btn-ghost h-8 px-3 text-body-sm">
                Já confirmei, entrar
              </Link>
            </div>
          </div>
        </motion.div>
      </AuthLayout>
    );
  }

  const usernameHint = (() => {
    const formatError = username ? validationError(usernameSchema, username) : null;
    if (formatError) return { tone: 'error' as const, text: formatError };
    switch (availability.status) {
      case 'checking':
        return { tone: 'muted' as const, text: 'Conferindo…', icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> };
      case 'available':
        return { tone: 'ok' as const, text: 'Disponível', icon: <Check className="h-3.5 w-3.5" /> };
      case 'taken':
        return { tone: 'error' as const, text: 'Já tem dono. Tente outro.', icon: <X className="h-3.5 w-3.5" /> };
      default:
        return { tone: 'muted' as const, text: 'Letras sem acento, números e _. Dá para trocar depois.' };
    }
  })();

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Anote o que viu, dê notas do seu jeito e troque teorias com quem gosta das mesmas histórias."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="link font-medium">
            Entrar
          </Link>
        </>
      }
    >
      {GOOGLE_AUTH_ENABLED && (
        <>
          <Button variant="secondary" size="lg" className="w-full" onClick={google} loading={googleLoading} icon={<GoogleIcon />}>
            Continuar com Google
          </Button>
          <Divider>ou com email</Divider>
        </>
      )}

      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="reg-email" error={errors.email}>
          <Input id="reg-email" type="email" autoComplete="email" value={email} onChange={(e) => onEmail(e.target.value)} invalid={!!errors.email} autoFocus />
        </Field>

        <Field label="Nome de usuário" htmlFor="reg-username" error={errors.username}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle">@</span>
            <Input
              id="reg-username"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsernameTouched(true);
                setUsername(e.target.value.toLowerCase().replace(/\s/g, ''));
              }}
              invalid={!!errors.username || usernameHint.tone === 'error'}
              className="pl-8"
              maxLength={30}
            />
          </div>
          {!errors.username && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={usernameHint.text}
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex items-center gap-1 text-caption ${usernameHint.tone === 'ok' ? 'text-success' : usernameHint.tone === 'error' ? 'text-error' : 'text-fg-muted'}`}
              >
                {'icon' in usernameHint && usernameHint.icon}
                {usernameHint.text}
              </motion.p>
            </AnimatePresence>
          )}
        </Field>

        <Field label="Senha" htmlFor="reg-password" error={errors.password}>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              invalid={!!errors.password}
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
          {password && <PasswordStrength score={strength} />}
          {!password && !errors.password && <p className="text-caption text-fg-muted">Pelo menos 8 caracteres, com letras e números.</p>}
        </Field>

        {errors.form && (
          <div role="alert" className="rounded-xl border border-error/40 bg-error-light px-4 py-3 text-body-sm text-fg">
            {errors.form}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Criar conta
        </Button>
        <p className="text-center text-caption text-fg-subtle">
          Ao criar a conta você concorda com os{' '}
          <Link to="/legal/termos" className="link font-medium">
            Termos de uso
          </Link>{' '}
          e a{' '}
          <Link to="/legal/privacidade" className="link font-medium">
            Política de privacidade
          </Link>
          .
        </p>
      </form>
    </AuthLayout>
  );
}
