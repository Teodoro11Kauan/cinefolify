import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { completeAuthFromUrl } from '@cinefolify/api/auth-platform';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import { Button, Text } from '@cinefolify/ui';

/**
 * Destino dos links de confirmação de email e do login com Google
 * (cinefolify://auth/callback?code=...). Troca o code pela sessão.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const url = Linking.useURL();
  const params = useLocalSearchParams<Record<string, string>>();
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    // A URL completa pode vir do Linking ou só os parâmetros pela rota
    const query = Object.entries(params)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`)
      .join('&');
    const source = url && /[?#]/.test(url) ? url : query ? `cinefolify://auth/callback?${query}` : null;
    if (!source) return;
    done.current = true;
    completeAuthFromUrl(source).then(({ error: authError }) => {
      if (authError) setError(authErrorMessage(authError));
      else router.replace('/' as Href);
    });
  }, [url, params, router]);

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-bg px-8">
      {error ? (
        <>
          <Text className="text-center text-heading-md">Não deu para entrar com esse link</Text>
          <Text className="text-center text-body-md text-fg-muted">{error}</Text>
          <Button onPress={() => router.replace('/login' as Href)}>Ir para o login</Button>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color="#F4743B" />
          <Text className="text-body-md text-fg-muted">Confirmando sua conta…</Text>
        </>
      )}
    </View>
  );
}
