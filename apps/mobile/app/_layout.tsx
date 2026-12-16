// Precisa vir antes de qualquer import que use URL/URLSearchParams (supabase-js)
import 'react-native-url-polyfill/auto';
import '../src/lib/interop';
import { useEffect } from 'react';
import { ActivityIndicator, View, useColorScheme } from 'react-native';
import { Stack, SplashScreen, useRouter, useSegments, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { Comfortaa_500Medium, Comfortaa_700Bold } from '@expo-google-fonts/comfortaa';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useProfile } from '@cinefolify/core/hooks';
import { Providers } from '../src/providers';
import '../src/global.css';

// Segura a splash até as fontes da marca carregarem (evita "pulo" de fonte)
SplashScreen.preventAutoHideAsync();

// Rotas que funcionam sem login
const PUBLIC_ROOTS = new Set(['(auth)', 'auth', 'legal']);

/**
 * Decide para onde a pessoa vai: sem sessão → login; logada mas sem
 * onboarding → onboarding; link de troca de senha → nova senha.
 */
function AuthGate() {
  const { user, loading, passwordRecovery } = useAuth();
  const profile = useProfile(user?.id ?? null);
  // string[]: os tipos gerados das rotas (typedRoutes) ficam velhos até o próximo `expo start`
  const segments = useSegments() as string[];
  const router = useRouter();
  const root = segments[0] ?? '';
  const inPublic = PUBLIC_ROOTS.has(root);
  const inOnboarding = root === 'onboarding';

  useEffect(() => {
    if (loading) return;
    if (passwordRecovery) {
      if (!(root === 'auth' && segments[1] === 'reset')) router.replace('/auth/reset' as Href);
      return;
    }
    if (!user) {
      if (!inPublic) router.replace('/login' as Href);
      return;
    }
    // Callback do OAuth/email resolve sozinho e depois manda para o feed
    if (root === 'auth') return;
    // Privacidade e termos abrem para qualquer um, logado ou não
    if (root === 'legal') return;
    if (profile.isLoading) return;
    // Antes da migration da Sprint 1 a coluna não existe: não prende ninguém no onboarding
    const needsOnboarding = !!profile.data && 'onboarded_at' in profile.data && !profile.data.onboarded_at;
    if (needsOnboarding && !inOnboarding) {
      router.replace('/onboarding' as Href);
    } else if (!needsOnboarding && (root === '(auth)' || inOnboarding)) {
      router.replace('/' as Href);
    }
  }, [loading, user, passwordRecovery, profile.isLoading, profile.data, root, inPublic, inOnboarding, segments, router]);

  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Comfortaa_500Medium,
    Comfortaa_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  // Se a fonte falhar, segue com a do sistema em vez de travar na splash
  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: scheme === 'dark' ? '#1B1B1E' : '#F9FBF2' }}>
        <ActivityIndicator color="#F4743B" />
      </View>
    );
  }

  return (
    <Providers>
      <StatusBar style="auto" />
      <AuthGate />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: scheme === 'dark' ? '#1B1B1E' : '#F9FBF2' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="title/[id]" />
        <Stack.Screen name="review/[id]" />
        <Stack.Screen name="review/editor" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="theory/[id]" />
        <Stack.Screen name="theory/editor" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="u/[username]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="legal/[doc]" />
        <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
        <Stack.Screen name="auth/reset" options={{ animation: 'fade' }} />
      </Stack>
    </Providers>
  );
}
