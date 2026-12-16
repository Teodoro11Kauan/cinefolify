import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { GOOGLE_AUTH_ENABLED, useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { emailSchema, validationError } from '@cinefolify/core/utils';
import { Button, Input, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { AuthShell, OrDivider } from '../../src/components/AuthShell';

export default function LoginScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const { signIn, signInWithGoogle, resendConfirmation } = useAuth();
  const passwordRef = useRef<TextInput>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const submit = async () => {
    const next = {
      email: validationError(emailSchema, email) ?? undefined,
      password: password ? undefined : 'Digite sua senha.',
    };
    setErrors(next);
    setUnconfirmed(false);
    if (next.email || next.password) return;
    setLoading(true);
    const { error } = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const code = (error as { code?: string }).code;
      if (code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) setUnconfirmed(true);
      setErrors({ form: authErrorMessage(error) });
      return;
    }
    // O AuthGate leva para o feed (ou onboarding)
  };

  const google = async () => {
    setGoogleLoading(true);
    const { error, cancelled } = await signInWithGoogle();
    setGoogleLoading(false);
    if (error) setErrors({ form: authErrorMessage(error) });
    else if (cancelled) return;
  };

  const resend = async () => {
    const { error } = await resendConfirmation(email.trim().toLowerCase());
    if (error) toast({ type: 'error', title: 'Não deu para reenviar', description: authErrorMessage(error) });
    else toast({ type: 'success', title: 'Link reenviado', description: 'Confira a caixa de entrada e o spam.' });
  };

  return (
    <AuthShell
      title="Bom te ver de novo."
      subtitle="Suas listas, reviews e teorias estão te esperando."
      footer={
        <View className="flex-row items-center justify-center gap-1">
          <Text className="text-body-sm text-fg-muted">Ainda não tem conta?</Text>
          <Link href={'/register' as Href} asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <Text className="text-body-sm font-semibold text-accent-text">Criar conta</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <Input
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
      <View className="gap-1.5">
        <Input
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
          }}
          error={errors.password}
          placeholder="Sua senha"
          secureTextEntry={!showPassword}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <View className="flex-row items-center justify-between">
          <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={8} className="flex-row items-center gap-1" accessibilityRole="button">
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors['fg-muted']} />
            <Text className="text-caption text-fg-muted">{showPassword ? 'Esconder' : 'Mostrar'} senha</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/forgot?email=${encodeURIComponent(email)}` as Href)} hitSlop={8} accessibilityRole="link">
            <Text className="text-caption font-semibold text-accent-text">Esqueci a senha</Text>
          </Pressable>
        </View>
      </View>

      {errors.form ? (
        <View className="gap-2 rounded-xl bg-error-light px-4 py-3" accessibilityLiveRegion="polite">
          <Text className="text-body-sm">{errors.form}</Text>
          {unconfirmed && (
            <Pressable onPress={resend} hitSlop={6} accessibilityRole="button">
              <Text className="text-body-sm font-semibold text-accent-text">Reenviar link de confirmação</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <Button size="lg" onPress={submit} loading={loading}>
        Entrar
      </Button>
      {GOOGLE_AUTH_ENABLED && (
        <>
          <OrDivider />
          <Button
            size="lg"
            variant="outline"
            onPress={google}
            loading={googleLoading}
            icon={<Ionicons name="logo-google" size={18} color={colors.fg} />}
          >
            Entrar com Google
          </Button>
        </>
      )}
    </AuthShell>
  );
}
