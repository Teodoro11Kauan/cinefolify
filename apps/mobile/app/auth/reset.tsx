import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { completeAuthFromUrl } from '@cinefolify/api/auth-platform';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { passwordSchema, passwordStrength, validationError } from '@cinefolify/core/utils';
import { Button, Input, Text, useToast } from '@cinefolify/ui';
import { AuthShell, StrengthMeter } from '../../src/components/AuthShell';

/**
 * Nova senha. Chega aqui pelo link do email (cinefolify://auth/reset?code=...)
 * ou pelo evento PASSWORD_RECOVERY do Supabase.
 */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const { toast } = useToast();
  const url = Linking.useURL();
  const params = useLocalSearchParams<Record<string, string>>();
  const { session, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const exchanged = useRef(false);

  // Troca o code do link pela sessão de recuperação
  useEffect(() => {
    if (exchanged.current) return;
    const hasCode = (url && /[?#&](code|access_token)=/.test(url)) || params.code || params.access_token;
    if (!hasCode) return;
    exchanged.current = true;
    const query = Object.entries(params)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    completeAuthFromUrl(url && /[?#]/.test(url) ? url : `cinefolify://auth/reset?${query}`).then(({ error: e }) => {
      if (e) setLinkError(authErrorMessage(e));
    });
  }, [url, params]);

  const submit = async () => {
    const err = validationError(passwordSchema, password) ?? (password !== confirm ? 'As senhas não são iguais.' : null);
    setError(err);
    if (err) return;
    setLoading(true);
    const { error: e } = await updatePassword(password);
    setLoading(false);
    if (e) {
      setError(authErrorMessage(e));
      return;
    }
    toast({ type: 'success', title: 'Senha trocada', description: 'Pronto, já pode usar a nova.' });
    router.replace('/' as Href);
  };

  if (linkError || (!session && !url && !params.code)) {
    return (
      <AuthShell back title="Link expirado." subtitle={linkError ?? 'Abra o link mais recente que chegou no seu email.'} showMascot={false}>
        <Button size="lg" onPress={() => router.replace('/forgot' as Href)}>
          Pedir outro link
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Crie uma senha nova." subtitle="Depois disso você já entra direto." showMascot={false}>
      <View className="gap-2">
        <Input
          label="Nova senha"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (error) setError(null);
          }}
          placeholder="Mínimo de 8, com letra e número"
          secureTextEntry
          autoComplete="password-new"
          textContentType="newPassword"
        />
        <StrengthMeter score={passwordStrength(password)} />
      </View>
      <Input
        label="Repita a senha"
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          if (error) setError(null);
        }}
        error={error ?? undefined}
        secureTextEntry
        autoComplete="password-new"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button size="lg" onPress={submit} loading={loading} disabled={!session}>
        Salvar senha
      </Button>
      {!session ? <Text className="text-center text-caption text-fg-subtle">Validando o link…</Text> : null}
    </AuthShell>
  );
}
