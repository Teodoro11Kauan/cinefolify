import { useEffect, useMemo, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useCompleteOnboarding,
  useDebounce,
  useTMDBMovieGenres,
  useTMDBTVGenres,
  useUploadAvatar,
  useUsernameAvailability,
} from '@cinefolify/core/hooks';
import { cn, usernameSchema, validationError } from '@cinefolify/core/utils';
import { Avatar, Button, Input, Text, useToast } from '@cinefolify/ui';
import { useMe } from '../src/lib/session';
import { pickAvatarImage } from '../src/lib/native';

const mascot = require('../assets/brand/mascot.png');

type Step = 0 | 1;

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const { userId, profile, user } = useMe();
  const complete = useCompleteOnboarding();
  const upload = useUploadAvatar();
  const movieGenres = useTMDBMovieGenres();
  const tvGenres = useTMDBTVGenres();

  const [step, setStep] = useState<Step>(0);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [genres, setGenres] = useState<number[]>([]);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  // Preenche com o que veio do cadastro (ou do Google)
  useEffect(() => {
    if (!profile) return;
    setDisplayName((v) => v || profile.display_name || '');
    setUsername((v) => v || profile.username || '');
    setBio((v) => v || profile.bio || '');
    setGenres((v) => (v.length ? v : profile.favorite_genres ?? []));
  }, [profile]);

  const debounced = useDebounce(username, 400);
  const availability = useUsernameAvailability(debounced, userId);

  const allGenres = useMemo(() => {
    const map = new Map<number, string>();
    for (const g of [...(movieGenres.data?.genres ?? []), ...(tvGenres.data?.genres ?? [])]) {
      if (!map.has(g.id)) map.set(g.id, g.name);
    }
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [movieGenres.data, tvGenres.data]);

  const nextFromProfile = () => {
    const err =
      validationError(usernameSchema, username) ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : null);
    setUsernameError(err);
    if (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setStep(1);
  };

  const finish = () => {
    if (!userId) return;
    complete.mutate(
      { userId, username, displayName: displayName || username, bio, favoriteGenres: genres },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          toast({ type: 'success', title: 'Tudo pronto', description: 'Busque um título para começar sua lista.' });
        },
        onError: (e) => {
          const taken = /duplicate|unique/i.test(e.message);
          if (taken) {
            setStep(0);
            setUsernameError('Esse nome de usuário acabou de ser usado. Tente outro.');
          } else toast({ type: 'error', title: 'Não deu para salvar', description: e.message });
        },
      }
    );
  };

  const changeAvatar = async () => {
    if (!userId) return;
    const picked = await pickAvatarImage();
    if (!picked) return;
    upload.mutate(
      { userId, file: picked.data, contentType: picked.contentType },
      { onError: (e) => toast({ type: 'error', title: 'Não deu para enviar a foto', description: e.message }) }
    );
  };

  const toggleGenre = (id: number) => {
    Haptics.selectionAsync();
    setGenres((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-row items-center gap-2 px-6" style={{ paddingTop: insets.top + 16 }}>
        {[0, 1].map((i) => (
          <View key={i} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-accent' : 'bg-border')} />
        ))}
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-6 pb-8 pt-6" contentContainerStyle={{ flexGrow: 1 }}>
        {step === 0 ? (
          <Animated.View key="profile" entering={FadeInRight.duration(240)} exiting={FadeOutLeft.duration(160)} className="gap-6">
            <View className="flex-row items-start">
              <View className="flex-1 gap-2 pr-3">
                <Text className="text-caption font-semibold uppercase tracking-widest text-accent-text">Passo 1 de 2</Text>
                <Text className="text-display-sm">Como te chamam por aqui?</Text>
                <Text className="text-body-md text-fg-muted">É assim que seus amigos vão te achar e te marcar.</Text>
              </View>
              <Image source={mascot} style={{ width: 72, height: 68 }} resizeMode="contain" accessible={false} />
            </View>

            <Pressable onPress={changeAvatar} className="flex-row items-center gap-4 self-start active:opacity-70" accessibilityRole="button" accessibilityLabel="Escolher foto de perfil">
              <View>
                <Avatar source={profile?.avatar_url ? { uri: profile.avatar_url } : undefined} fallback={displayName || username || user?.email || '?'} size="xl" />
                <View className="absolute -bottom-1 -right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-bg bg-accent">
                  <Ionicons name={upload.isPending ? 'hourglass-outline' : 'camera'} size={15} color="#1B1B1E" />
                </View>
              </View>
              <View>
                <Text className="text-body-md font-semibold">{profile?.avatar_url ? 'Trocar foto' : 'Pôr uma foto'}</Text>
                <Text className="text-caption text-fg-muted">Opcional</Text>
              </View>
            </Pressable>

            <Input label="Nome" value={displayName} onChangeText={setDisplayName} placeholder="Como aparece nas reviews" autoComplete="name" maxLength={60} />
            <Input
              label="Nome de usuário"
              value={username}
              onChangeText={(t) => {
                setUsername(t.toLowerCase().replace(/\s/g, '_'));
                setUsernameError(null);
              }}
              error={usernameError ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : undefined)}
              hint={
                availability.status === 'checking'
                  ? 'Conferindo…'
                  : availability.status === 'available' || availability.status === 'mine'
                    ? 'Disponível'
                    : 'Letras sem acento, números e _'
              }
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
              leftIcon={<Text className="text-body-md text-fg-subtle">@</Text>}
            />
            <Input
              label="Bio"
              value={bio}
              onChangeText={setBio}
              placeholder="Ex.: maratono sci-fi e choro em animação"
              multiline
              maxLength={160}
              hint={`${bio.length}/160`}
            />
            <View className="mt-auto pt-4">
              <Button size="lg" onPress={nextFromProfile}>
                Continuar
              </Button>
            </View>
          </Animated.View>
        ) : (
          <Animated.View key="genres" entering={FadeInRight.duration(240)} className="gap-6">
            <View className="gap-2">
              <Text className="text-caption font-semibold uppercase tracking-widest text-accent-text">Passo 2 de 2</Text>
              <Text className="text-display-sm">O que te prende na frente da tela?</Text>
              <Text className="text-body-md text-fg-muted">Escolha quantos quiser. Isso ajuda a montar suas sugestões.</Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {allGenres.length === 0
                ? Array.from({ length: 12 }, (_, i) => <View key={i} className="h-10 w-24 rounded-full bg-bg-subtle" />)
                : allGenres.map((g) => {
                    const on = genres.includes(g.id);
                    return (
                      <Pressable
                        key={g.id}
                        onPress={() => toggleGenre(g.id)}
                        className={cn(
                          'min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-4 py-2 active:opacity-70',
                          on ? 'border-accent bg-accent' : 'border-border bg-bg-elevated'
                        )}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                      >
                        {on && <Ionicons name="checkmark" size={15} color="#1B1B1E" />}
                        <Text className={cn('text-body-sm', on ? 'font-semibold text-[#1B1B1E]' : 'text-fg')}>{g.name}</Text>
                      </Pressable>
                    );
                  })}
            </View>
            <View className="mt-auto gap-3 pt-4">
              <Button size="lg" onPress={finish} loading={complete.isPending}>
                {genres.length ? `Pronto, ${genres.length} ${genres.length === 1 ? 'gênero' : 'gêneros'}` : 'Pular e começar'}
              </Button>
              <Button variant="ghost" onPress={() => setStep(0)}>
                Voltar
              </Button>
            </View>
          </Animated.View>
        )}
      </ScrollView>
      <View style={{ height: insets.bottom }} className="bg-bg" />
    </KeyboardAvoidingView>
  );
}
