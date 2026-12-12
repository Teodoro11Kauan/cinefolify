import { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator, FlatList } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useProfile, useUserTitles, useUserReviews, useUserTheories, useFollowers, useFollowing, useUploadAvatar, useUpdateProfile, useToggleFollow } from '@cinefolify/core/hooks';
import { tmdb } from '@cinefolify/api/tmdb-client';
import { Box, Text as UIText, Card, Avatar, Button, Badge, Input, Modal, ActionSheet } from '@cinefolify/ui';
import { cn, formatRelativeTime } from '@cinefolify/core/utils';
import { Settings, Edit, LogOut, UserPlus, UserMinus, Heart, BookOpen, Lightbulb, ChevronRight, Camera, Image as ImageIcon, Bell, Shield, HelpCircle, ChevronLeft, CheckCircle, Clock } from 'lucide-react-native';

const TABS = [
  { key: 'reviews', label: 'Reviews', icon: Heart },
  { key: 'theories', label: 'Teorias', icon: Lightbulb },
  { key: 'lists', label: 'Listas', icon: BookOpen },
] as const;

type ProfileTab = 'reviews' | 'theories' | 'lists';

interface EditableProfile {
  display_name: string;
  username: string;
  bio: string;
  avatar_url: string | null;
}

export default function ProfileScreen() {
  const { user: authUser, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('reviews');
  const [editing, setEditing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [avatarSource, setAvatarSource] = useState<string | null>(null);
  const [editableProfile, setEditableProfile] = useState<EditableProfile>({
    display_name: '',
    username: '',
    bio: '',
    avatar_url: null,
  });

  const userId = authUser?.id || null;

  const { data: profile, isLoading: profileLoading, refetch: refetchProfile } = useProfile(userId);
  const { data: userTitles } = useUserTitles(userId);
  const { data: userReviews } = useUserReviews(userId);
  const { data: userTheories } = useUserTheories(userId);
  const { data: followers } = useFollowers(userId);
  const { data: following } = useFollowing(userId);

  const updateProfileMutation = useUpdateProfile();
  const uploadAvatarMutation = useUploadAvatar();
  const toggleFollowMutation = useToggleFollow();

  useFocusEffect(
    useCallback(() => {
      refetchProfile();
    }, [refetchProfile])
  );

  // Sync editableProfile with profile data when it loads
  if (profile && !editing) {
    setEditableProfile({
      display_name: profile.display_name || '',
      username: profile.username || '',
      bio: profile.bio || '',
      avatar_url: profile.avatar_url,
    });
  }

  const stats = {
    watched: userTitles?.filter(t => t.status === 'watched').length || 0,
    watching: userTitles?.filter(t => t.status === 'watching').length || 0,
    interested: userTitles?.filter(t => t.status === 'interested').length || 0,
    reviews: userReviews?.length || 0,
    theories: userTheories?.length || 0,
    followers: followers?.length || 0,
    following: following?.length || 0,
  };

  const handleAvatarPick = async () => {
    // TODO: Implement image picker (expo-image-picker)
    Alert.alert('Avatar', 'Selecione uma imagem da galeria ou tire uma foto');
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    await updateProfileMutation.mutateAsync({
      ...profile,
      display_name: editableProfile.display_name,
      username: editableProfile.username,
      bio: editableProfile.bio,
    });
    setEditing(false);
  };

  const handleLogout = () => {
    Alert.alert('Sair', 'Tem certeza que deseja sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  if (authLoading || profileLoading) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator size="large" color="#F4743B" />
      </Box>
    );
  }

  if (!authUser) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center p-4">
        <UIText className="text-heading-md font-bold text-fg text-center mb-4">
          Faça login para ver seu perfil
        </UIText>
        <Button variant="primary" onPress={() => {}}>
          Entrar
        </Button>
      </Box>
    );
  }

  const displayName = editableProfile.display_name || profile?.display_name || authUser.user_metadata?.display_name || authUser.email?.split('@')[0] || 'Usuário';
  const username = editableProfile.username || profile?.username || authUser.user_metadata?.username || '@usuario';

  return (
    <Box className="flex-1 bg-bg" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatarSection}>
            <View style={styles.avatarWrapper}>
              <Avatar
                source={avatarSource || editableProfile.avatar_url || profile?.avatar_url ? { uri: avatarSource || editableProfile.avatar_url || profile?.avatar_url } : undefined}
                fallback={displayName.charAt(0).toUpperCase()}
                size="xl"
              />
              {editing && (
                <TouchableOpacity onPress={handleAvatarPick} style={styles.avatarEditBtn} activeOpacity={0.8}>
                  <Camera style={{ width: 20, height: 20, color: '#F9FBF2' } as any} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.nameSection}>
              {editing ? (
                <Input
                  value={editableProfile.display_name}
                  onChangeText={(text: string) => setEditableProfile(prev => ({ ...prev, display_name: text }))}
                  placeholder="Nome de exibição"
                  className="w-48 text-center text-heading-sm font-bold text-fg"
                />
              ) : (
                <UIText className="text-heading-md font-bold text-fg">{displayName}</UIText>
              )}
              {editing ? (
                <Input
                  value={editableProfile.username}
                  onChangeText={(text: string) => setEditableProfile(prev => ({ ...prev, username: text }))}
                  placeholder="@username"
                  className="w-48 text-center text-body-sm text-fg-muted"
                />
              ) : (
                <UIText className="text-body-md text-fg-muted">@{username}</UIText>
              )}
            </View>
          </View>

          {profile?.bio && !editing && (
            <UIText className="text-body-md text-fg mt-3 px-4" style={styles.bio}>
              {profile.bio}
            </UIText>
          )}

          {editing && (
            <Input
              value={editableProfile.bio}
              onChangeText={(text: string) => setEditableProfile(prev => ({ ...prev, bio: text }))}
              placeholder="Conte algo sobre você..."
              multiline
              numberOfLines={3}
              className="mt-3 px-4"
            />
          )}

          <View style={styles.statsRow}>
            <TouchableOpacity onPress={() => {}} style={styles.statItem} activeOpacity={0.7}>
              <UIText className="text-display-sm font-bold text-fg">{stats.watched + stats.watching + stats.interested}</UIText>
              <UIText className="text-body-xs text-fg-muted">Títulos</UIText>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {}} style={styles.statItem} activeOpacity={0.7}>
              <UIText className="text-display-sm font-bold text-fg">{stats.reviews}</UIText>
              <UIText className="text-body-xs text-fg-muted">Reviews</UIText>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {}} style={styles.statItem} activeOpacity={0.7}>
              <UIText className="text-display-sm font-bold text-fg">{stats.theories}</UIText>
              <UIText className="text-body-xs text-fg-muted">Teorias</UIText>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {}} style={[styles.statItem, styles.statItemLast]} activeOpacity={0.7}>
              <UIText className="text-display-sm font-bold text-fg">{stats.followers}</UIText>
              <UIText className="text-body-xs text-fg-muted">Seguidores</UIText>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.tabBar}>
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
                >
                  <Icon style={{ width: 20, height: 20, marginRight: 4, color: activeTab === tab.key ? '#F4743B' : '#8A90A0' } as any} />
                  <UIText className={cn('text-body-sm font-medium', activeTab === tab.key ? 'text-accent-text' : 'text-fg')}>
                    {tab.label}
                  </UIText>
                </TouchableOpacity>
              );
            })}
          </View>

          {activeTab === 'reviews' && (
            <View style={styles.tabContent}>
              {userReviews?.length === 0 ? (
                <Box className="py-12 items-center">
                  <Heart style={{ width: 48, height: 48, color: '#8A90A0', opacity: 0.5 } as any} />
                  <UIText className="text-body-md text-fg-muted text-center">
                    Nenhuma review publicada ainda
                  </UIText>
                </Box>
              ) : (
                userReviews?.map(review => (
                  <Card key={review.id} className="mb-3">
                    <View style={styles.reviewCard}>
                      {review.titles && review.titles.poster_path && (
                        <Image
                          source={{ uri: tmdb.getImageUrl(review.titles.poster_path, 'w92')! }}
                          style={styles.reviewPoster}
                          resizeMode="cover"
                        />
                      )}
                      <View style={{ flex: 1, paddingLeft: 12 }}>
                        <View style={styles.reviewHeader}>
                          <UIText className="text-body-sm font-semibold text-fg" numberOfLines={1}>
                            {review.titles?.title}
                          </UIText>
                          <UIText className="text-body-xs text-fg-muted">
                            {review.created_at ? formatRelativeTime(review.created_at) : ''}
                          </UIText>
                        </View>
                        <View style={styles.reviewRating}>
                          {[...Array(10)].map((_, i) => (
                            <UIText
                              key={i}
                              className={cn('text-body-xs', i < Math.round(review.rating_overall) ? 'text-warning' : 'text-fg-subtle')}
                            >
                              ★
                            </UIText>
                          ))}
                        </View>
                        <UIText className="text-body-sm text-fg-muted mt-1 line-clamp-2">
                          {review.content}
                        </UIText>
                      </View>
                    </View>
                  </Card>
                ))
              )}
            </View>
          )}

          {activeTab === 'theories' && (
            <View style={styles.tabContent}>
              {userTheories?.length === 0 ? (
                <Box className="py-12 items-center">
                  <Lightbulb style={{ width: 48, height: 48, color: '#8A90A0', opacity: 0.5 } as any} />
                  <UIText className="text-body-md text-fg-muted text-center">
                    Nenhuma teoria publicada ainda
                  </UIText>
                </Box>
              ) : (
                userTheories?.map(theory => (
                  <Card key={theory.id} className="mb-3">
                    <View style={styles.theoryCard}>
                      <View style={styles.theoryIcon}>
                        {theory.type === 'canvas' ? (
                          <View style={styles.theoryIconCanvas}>
                            <UIText className="text-body-sm font-bold text-accent-text">🎨</UIText>
                          </View>
                        ) : (
                          <View style={styles.theoryIconMarkdown}>
                            <UIText className="text-body-sm font-bold text-success">📝</UIText>
                          </View>
                        )}
                      </View>
                      <View style={{ flex: 1, paddingLeft: 12 }}>
                        <UIText className="text-body-sm font-semibold text-fg">{theory.name}</UIText>
                        <UIText className="text-body-xs text-fg-muted">
                          {theory.titles?.title} · {theory.created_at ? formatRelativeTime(theory.created_at) : ''}
                        </UIText>
                        <Badge variant={theory.is_private ? 'outline' : 'secondary'} className="mt-1 text-xs">
                          {theory.is_private ? 'Privada' : 'Pública'}
                        </Badge>
                      </View>
                    </View>
                  </Card>
                ))
              )}
            </View>
          )}

          {activeTab === 'lists' && (
            <View style={styles.tabContent}>
              {(['watched', 'watching', 'interested'] as const).map(status => {
                const list = userTitles?.filter(t => t.status === status) || [];
                if (list.length === 0) return null;
                const Icon = status === 'watched' ? CheckCircle : status === 'watching' ? Clock : Heart;
                return (
                  <View key={status} style={styles.listSection}>
                    <View style={styles.listSectionHeader}>
                      <Icon style={{ width: 16, height: 16, marginRight: 8, color: status === 'watched' ? '#2F7A52' : status === 'watching' ? '#F4743B' : '#E8A33D' } as any} />
                      <UIText className="text-body-sm font-semibold text-fg">{status.charAt(0).toUpperCase() + status.slice(1)}</UIText>
                      <UIText className="text-body-xs text-fg-muted">{list.length}</UIText>
                    </View>
                    <FlatList
                      data={list.slice(0, 5)}
                      keyExtractor={item => item.id}
                      renderItem={({ item }) => (
                        <TouchableOpacity style={styles.listMiniItem} activeOpacity={0.7}>
                          {item.titles?.poster_path && (
                            <Image
                              source={{ uri: tmdb.getImageUrl(item.titles.poster_path, 'w92')! }}
                              style={styles.listMiniPoster}
                              resizeMode="cover"
                            />
                          )}
                          <UIText className="text-body-xs text-fg" numberOfLines={1}>
                            {item.titles?.title}
                          </UIText>
                        </TouchableOpacity>
                      )}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.listMiniContent}
                    />
                  </View>
                );
              })}
              {userTitles?.length === 0 && (
                <Box className="py-12 items-center">
                  <BookOpen style={{ width: 48, height: 48, color: '#8A90A0', opacity: 0.5 } as any} />
                  <UIText className="text-body-md text-fg-muted text-center">
                    Suas listas estão vazias
                  </UIText>
                </Box>
              )}
            </View>
          )}
        </ScrollView>

        {editing && (
          <View style={styles.editBar}>
            <Button variant="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }}>
              Cancelar
            </Button>
            <Button variant="primary" onPress={handleSaveProfile} style={{ flex: 1 }}>
              Salvar
            </Button>
          </View>
        )}
      </Box>
    );
  }

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#F4743B',
    padding: 6,
    borderRadius: 20,
  },
  nameSection: {
    flex: 1,
  },
  bio: {
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E3E6DA',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statItemLast: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: '#E3E6DA',
  },
  tabBar: {
    flexDirection: 'row',
    marginTop: 20,
    paddingHorizontal: 16,
    gap: 8,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#EFF1E6',
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: '#FDE3D6',
  },
  tabContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  reviewCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  reviewPoster: {
    width: 56,
    height: 84,
    borderRadius: 6,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reviewRating: {
    flexDirection: 'row',
  },
  theoryCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  theoryIcon: {
    flexShrink: 0,
  },
  theoryIconCanvas: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#FDE3D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  theoryIconMarkdown: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listSection: {
    marginBottom: 20,
  },
  listSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  listMiniContent: {
    gap: 8,
    paddingHorizontal: 16,
  },
  listMiniItem: {
    width: 72,
    alignItems: 'center',
  },
  listMiniPoster: {
    width: 72,
    height: 108,
    borderRadius: 8,
    marginBottom: 6,
  },
  editBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#F9FBF2',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E3E6DA',
    gap: 12,
  },
});