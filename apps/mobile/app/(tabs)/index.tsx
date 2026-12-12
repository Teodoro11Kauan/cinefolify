import { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useFeed } from '@cinefolify/core/hooks';
import { Box, Text as UIText, Card, Avatar, Button, Skeleton, Badge } from '@cinefolify/ui';
import { cn, formatRelativeTime } from '@cinefolify/core/utils';
import { Heart, MessageSquare, Share2, MoreHorizontal, Bookmark, Flag } from 'lucide-react-native';

function FeedItem({ item, onLike, onComment, onShare, onBookmark, onReport }: any) {
  const isReview = item.type === 'review';
  const content = isReview ? item.content : item.markdown_content || item.canvas_json;
  const title = item.titles;
  const user = item.user;

  return (
    <Card className="mb-4">
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {}} activeOpacity={0.7}>
          <Avatar
            source={user?.avatar_url ? { uri: user.avatar_url } : undefined}
            fallback={user?.display_name || user?.username || 'U'}
            size="sm"
          />
        </TouchableOpacity>
        <View style={[styles.headerInfo, { flex: 1 }]}>
          <TouchableOpacity onPress={() => {}} activeOpacity={0.7}>
            <UIText className="text-body-sm font-semibold text-fg">
              {user?.display_name || user?.username}
            </UIText>
          </TouchableOpacity>
          <UIText className="text-body-xs text-fg-muted">
            {formatRelativeTime(item.created_at)} · {title ? (title.type === 'movie' ? 'Filme' : 'Série') : ''}
          </UIText>
        </View>
        {title && (
          <TouchableOpacity onPress={() => {}} activeOpacity={0.7} style={styles.titleBadge}>
            <UIText className="text-body-xs font-medium text-fg" numberOfLines={1}>
              {title.title}
            </UIText>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        {title && title.poster_path && (
          <TouchableOpacity onPress={() => {}} activeOpacity={0.7} style={styles.posterThumb}>
            <Image
              source={{ uri: `https://image.tmdb.org/t/p/w185${title.poster_path}` }}
              style={styles.posterImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          {isReview && item.rating_overall && (
            <View style={styles.ratingRow}>
              {[...Array(10)].map((_, i) => (
                <UIText
                  key={i}
                  className={cn('text-body-sm', i < Math.round(item.rating_overall) ? 'text-warning' : 'text-fg-subtle')}
                >
                  ★
                </UIText>
              ))}
              <UIText className="text-body-sm font-medium text-fg ml-2">
                {item.rating_overall.toFixed(1)}
              </UIText>
            </View>
          )}
          <UIText className="text-body-md text-fg" numberOfLines={4} style={styles.contentText}>
            {content}
          </UIText>
          {isReview && item.rating_criteria && item.rating_criteria.length > 0 && (
            <View style={styles.criteriaRow}>
              {item.rating_criteria.slice(0, 3).map((c: any, i: number) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {c.name}: {c.value}
                </Badge>
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={onLike} style={styles.actionBtn} activeOpacity={0.7}>
          <Heart
            style={[
              { width: 20, height: 20 },
              item.user_like ? { color: '#F4743B', fill: '#F4743B' } : { color: '#8A90A0' }
            ] as any}
          />
          <UIText style={[
            styles.actionText,
            item.user_like ? { color: '#F4743B' } : { color: '#8A90A0' }
          ]}>
            {item.likes_count || 0}
          </UIText>
        </TouchableOpacity>
        <TouchableOpacity onPress={onComment} style={styles.actionBtn} activeOpacity={0.7}>
          <MessageSquare
            style={{ width: 20, height: 20, color: '#8A90A0' } as any}
          />
          <UIText style={[styles.actionText, { color: '#8A90A0' }]}>
            {item.comments_count || 0}
          </UIText>
        </TouchableOpacity>
        <TouchableOpacity onPress={onShare} style={styles.actionBtn} activeOpacity={0.7}>
          <Share2
            style={{ width: 20, height: 20, color: '#8A90A0' } as any}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onBookmark} style={styles.actionBtn} activeOpacity={0.7}>
          <Bookmark
            style={{ width: 20, height: 20, color: '#8A90A0' } as any}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onReport} style={[styles.actionBtn, styles.actionBtnRight]} activeOpacity={0.7}>
          <MoreHorizontal
            style={{ width: 20, height: 20, color: '#8A90A0' } as any}
          />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function FeedSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3].map((_, i) => (
        <Card key={i} className="mb-4">
          <View style={styles.skeletonHeader}>
            <Skeleton style={styles.skeletonAvatar} />
            <View style={{ gap: 4 }}>
              <Skeleton style={styles.skeletonName} />
              <Skeleton style={styles.skeletonMeta} />
            </View>
          </View>
          <View style={styles.skeletonContent}>
            <Skeleton style={styles.skeletonPoster} />
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton style={styles.skeletonTextLong} />
              <Skeleton style={styles.skeletonTextShort} />
            </View>
          </View>
          <View style={styles.skeletonActions}>
            {[1, 2, 3, 4].map((_, j) => (
              <Skeleton key={j} style={styles.skeletonActionBtn} />
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}

export default function FeedScreen() {
  const { user, loading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: feed, isLoading, error, refetch } = useFeed(user?.id || null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (authLoading) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator size="large" color="#F4743B" />
      </Box>
    );
  }

  if (!user) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center p-4">
        <UIText className="text-heading-md font-bold text-fg text-center mb-4">
          Descubra o que seus amigos estão assistindo
        </UIText>
        <UIText className="text-body-md text-fg-muted text-center mb-6">
          Siga pessoas para ver reviews, teorias e atividades no seu feed.
        </UIText>
        <Button variant="primary" onPress={() => {}}>
          Explorar pessoas
        </Button>
      </Box>
    );
  }

  return (
    <Box className="flex-1 bg-bg" style={{ flex: 1 }}>
      <View style={styles.header}>
        <UIText className="text-display-md font-bold text-fg">Feed</UIText>
        <UIText className="text-body-sm text-fg-muted mt-1">
          Atividade de quem você segue
        </UIText>
      </View>

      <FlatList
        data={(feed || []) as any[]}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <FeedItem
            item={item}
            onLike={() => {}}
            onComment={() => {}}
            onShare={() => {}}
            onBookmark={() => {}}
            onReport={() => {}}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <Box className="flex-1 items-center justify-center p-8">
            <Heart
            style={{ width: 64, height: 64, color: '#8A90A0', opacity: 0.5 } as any}
          />
            <UIText style={styles.emptyTitle}>
              Feed vazio
            </UIText>
            <UIText style={styles.emptyText}>
              Siga pessoas para ver reviews, teorias e atividades delas aqui.
            </UIText>
            <Button variant="secondary" onPress={() => {}}>
              Descobrir pessoas
            </Button>
          </Box>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#F4743B']} />
        }
        contentContainerStyle={styles.listContent}
      />
    </Box>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  separator: {
    height: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  skeletonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
  },
  skeletonAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  skeletonName: {
    height: 16,
    width: 100,
    borderRadius: 4,
  },
  skeletonMeta: {
    height: 12,
    width: 80,
    borderRadius: 4,
  },
  skeletonContent: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  skeletonPoster: {
    width: 60,
    height: 90,
    borderRadius: 8,
  },
  skeletonTextLong: {
    height: 16,
    width: '100%',
    borderRadius: 4,
  },
  skeletonTextShort: {
    height: 16,
    width: '60%',
    borderRadius: 4,
  },
  skeletonActions: {
    flexDirection: 'row',
    gap: 16,
  },
  skeletonActionBtn: {
    width: 40,
    height: 20,
    borderRadius: 4,
  },
  feedItem: {
    marginBottom: 16,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 8,
  },
  titleBadge: {
    backgroundColor: '#EFF1E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    maxWidth: '40%',
  },
  content: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  posterThumb: {
    width: 60,
    height: 90,
    borderRadius: 8,
    overflow: 'hidden',
    flexShrink: 0,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  contentText: {
    lineHeight: 22,
  },
  criteriaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E3E6DA',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    flex: 1,
    justifyContent: 'center',
  },
  actionBtnRight: {
    justifyContent: 'flex-end',
    paddingRight: 0,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  emptyTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: 0,
    fontFamily: 'Comfortaa_700Bold',
    color: '#373F51',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    letterSpacing: 0,
    fontFamily: 'Poppins_400Regular',
    color: '#646B7D',
    textAlign: 'center',
    paddingHorizontal: 32,
    marginBottom: 16,
  },
});

