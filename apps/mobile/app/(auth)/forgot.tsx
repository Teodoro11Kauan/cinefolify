import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { emailSchema, validationError } from '@cinefolify/core/utils';
import { Button, Input, Text } from '@cinefolify/ui';
import { AuthShell } from '../../src/components/AuthShell';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    const err = validationError(emailSchema, email);
    setError(err);
    if (err) return;
    setLoading(true);
    const { error: authError } = await resetPassword(email.trim().toLowerCase());
    setLoading(false);
    if (authError) {
      setError(authErrorMessage(authError));
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <AuthShell back title="Link a caminho." subtitle={`Se existir uma conta com ${email.trim().toLowerCase()}, chega um email para criar uma senha nova.`}>
        <Text className="text-body-sm text-fg-muted">Abra o link neste celular. Ele traz você de volta para o app.</Text>
        <Button variant="outline" size="lg" onPress={() => router.replace('/login' as Href)}>
          Voltar para entrar
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell back title="Esqueceu a senha?" subtitle="Acontece. Mandamos um link para você criar outra." showMascot={false}>
      <Input
        label="Email da conta"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (error) setError(null);
        }}
        error={error ?? undefined}
        placeholder="voce@exemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={submit}
        autoFocus={!params.email}
      />
      <View className="pt-2">
        <Button size="lg" onPress={submit} loading={loading}>
          Enviar link
        </Button>
      </View>
    </AuthShell>
  );
}
