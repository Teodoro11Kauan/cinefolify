import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { GOOGLE_AUTH_ENABLED, useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { useDebounce, useUsernameAvailability } from '@cinefolify/core/hooks';
import { emailSchema, passwordSchema, passwordStrength, suggestUsername, usernameSchema, validationError } from '@cinefolify/core/utils';
import { Button, Input, Text, useThemeColors } from '@cinefolify/ui';
import { AuthShell, OrDivider, StrengthMeter } from '../../src/components/AuthShell';

export default function RegisterScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { signUp, signInWithGoogle } = useAuth();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const debounced = useDebounce(username, 450);
  const availability = useUsernameAvailability(debounced, null);
  const usernameHint =
    availability.status === 'checking'
      ? 'Conferindo…'
      : availability.status === 'available'
        ? 'Disponível'
        : availability.status === 'taken'
          ? undefined
          : 'Letras sem acento, números e _. Dá para trocar depois.';

  const submit = async () => {
    const next = {
      username:
        validationError(usernameSchema, username) ??
        (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : undefined),
      email: validationError(emailSchema, email) ?? undefined,
      password: validationError(passwordSchema, password) ?? undefined,
    };
    setErrors(next);
    if (next.username || next.email || next.password) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setLoading(true);
    const { error, needsConfirmation } = await signUp(email.trim().toLowerCase(), password, username.trim().toLowerCase());
    setLoading(false);
    if (error) {
      setErrors({ form: authErrorMessage(error) });
      return;
    }
    if (needsConfirmation) setSentTo(email.trim().toLowerCase());
    // Sem confirmação de email, a sessão já existe e o AuthGate leva ao onboarding
  };

  const google = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    setGoogleLoading(false);
    if (error) setErrors({ form: authErrorMessage(error) });
  };

  if (sentTo) {
    return (
      <AuthShell title="Confira seu email." subtitle={`Mandamos um link para ${sentTo}. Toque nele no celular para ativar a conta.`}>
        <View className="gap-2 rounded-2xl border border-border bg-bg-elevated p-4">
          <Text className="text-body-sm text-fg-muted">Não chegou em um minuto? Olhe a pasta de spam ou promoções.</Text>
        </View>
        <Button variant="outline" size="lg" onPress={() => router.replace('/login' as Href)}>
          Já confirmei, quero entrar
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      back
      title="Sua estante de cinema começa aqui."
      subtitle="Leva menos de um minuto."
      footer={
        <View className="flex-row items-center justify-center gap-1">
          <Text className="text-body-sm text-fg-muted">Já tem conta?</Text>
          <Link href={'/login' as Href} asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <Text className="text-body-sm font-semibold text-accent-text">Entrar</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <Input
        label="Nome de usuário"
        value={username}
        onChangeText={(t) => {
          setUsername(t.toLowerCase().replace(/\s/g, '_'));
          if (errors.username) setErrors((e) => ({ ...e, username: undefined }));
        }}
        onBlur={() => !username && email && setUsername(suggestUsername(email))}
        error={errors.username ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : undefined)}
        hint={usernameHint}
        placeholder="ex.: cinefilo_noturno"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        maxLength={30}
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        leftIcon={<Text className="text-body-md text-fg-subtle">@</Text>}
      />
      <Input
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
        placeholder="voce@exemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <View className="gap-2">
        <Input
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
          }}
          error={errors.password}
          placeholder="Mínimo de 8, com letra e número"
          secureTextEntry
          autoComplete="password-new"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <StrengthMeter score={passwordStrength(password)} />
      </View>

      {errors.form ? (
        <View className="rounded-xl bg-error-light px-4 py-3" accessibilityLiveRegion="polite">
          <Text className="text-body-sm">{errors.form}</Text>
        </View>
      ) : null}

      <Button size="lg" onPress={submit} loading={loading}>
        Criar conta
      </Button>
      {GOOGLE_AUTH_ENABLED && (
        <>
          <OrDivider />
          <Button size="lg" variant="outline" onPress={google} loading={googleLoading} icon={<Ionicons name="logo-google" size={18} color={colors.fg} />}>
            Continuar com Google
          </Button>
        </>
      )}
      <Text className="text-center text-caption text-fg-subtle">
        Ao criar a conta você concorda com os{' '}
        <Text className="text-caption font-semibold text-accent-text" onPress={() => router.push('/legal/termos' as Href)} accessibilityRole="link">
          Termos de uso
        </Text>{' '}
        e a{' '}
        <Text className="text-caption font-semibold text-accent-text" onPress={() => router.push('/legal/privacidade' as Href)} accessibilityRole="link">
          Política de privacidade
        </Text>
        . E em ser gentil com quem não viu o final ainda.
      </Text>
    </AuthShell>
  );
}
