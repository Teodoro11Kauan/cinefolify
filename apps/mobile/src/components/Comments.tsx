import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, TextInput, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useToggleLike,
  type CommentParent,
  type CommentWithUser,
} from '@cinefolify/core/hooks';
import { cn, formatRelativeTime } from '@cinefolify/core/utils';
import { Avatar, Skeleton, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { LikeButton } from './bits';
import { displayName } from '../lib/session';

const MAX = 2000;

/**
 * Comentários de uma review/teoria: lista em ordem de chegada e caixa de
 * resposta embaixo. O dono do conteúdo pode apagar qualquer comentário.
 */
export function Comments({
  parent,
  parentOwnerId,
  currentUserId,
}: {
  parent: CommentParent;
  parentOwnerId: string;
  currentUserId: string | null;
}) {
  const { data, isLoading, error, refetch } = useComments(parent, currentUserId);
  const create = useCreateComment();
  const { toast } = useToast();
  const colors = useThemeColors();
  const [text, setText] = useState('');

  const send = () => {
    const content = text.trim();
    if (!content || !currentUserId) return;
    create.mutate(
      { parent, userId: currentUserId, content },
      {
        onSuccess: () => setText(''),
        onError: (e) => toast({ type: 'error', title: 'Não deu para comentar', description: e.message }),
      }
    );
  };

  return (
    <View className="gap-4">
      <Text className="text-heading-sm">
        Comentários{data?.length ? <Text className="text-heading-sm text-fg-muted">{` · ${data.length}`}</Text> : null}
      </Text>

      {isLoading ? (
        <View className="gap-3">
          <Skeleton height={56} />
          <Skeleton height={56} />
        </View>
      ) : error ? (
        <Pressable onPress={() => refetch()} className="rounded-xl bg-error-light p-3" accessibilityRole="button">
          <Text className="text-body-sm">Não carregou. Toque para tentar de novo.</Text>
        </Pressable>
      ) : !data?.length ? (
        <Text className="text-body-sm text-fg-muted">Ninguém comentou ainda. Comece a conversa.</Text>
      ) : (
        <View className="gap-4">
          {data.map((c) => (
            <CommentRow key={c.id} comment={c} currentUserId={currentUserId} parentOwnerId={parentOwnerId} />
          ))}
        </View>
      )}

      {currentUserId ? (
        <View className="flex-row items-end gap-2 rounded-2xl border border-border bg-bg-elevated px-3 py-2">
          <TextInput
            value={text}
            onChangeText={(t) => setText(t.slice(0, MAX))}
            placeholder="Escreva um comentário"
            placeholderTextColor={colors['fg-subtle']}
            multiline
            className="max-h-32 flex-1 py-1.5 text-body-md text-fg"
            style={{ fontFamily: 'Poppins_400Regular' }}
            accessibilityLabel="Comentário"
          />
          <Pressable
            onPress={send}
            disabled={!text.trim() || create.isPending}
            className={cn('h-10 w-10 items-center justify-center rounded-full bg-accent', (!text.trim() || create.isPending) && 'opacity-40')}
            accessibilityRole="button"
            accessibilityLabel="Enviar comentário"
          >
            {create.isPending ? <ActivityIndicator color="#1B1B1E" /> : <Ionicons name="arrow-up" size={20} color="#1B1B1E" />}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function CommentRow({ comment, currentUserId, parentOwnerId }: { comment: CommentWithUser; currentUserId: string | null; parentOwnerId: string }) {
  const router = useRouter();
  const remove = useDeleteComment();
  const like = useToggleLike();
  const { toast } = useToast();
  const mine = comment.user_id === currentUserId;
  const canDelete = mine || parentOwnerId === currentUserId;
  const name = mine ? 'Você' : displayName(comment.user);

  const confirm = () =>
    Alert.alert('Apagar comentário?', mine ? undefined : 'Você pode moderar comentários no que você publicou.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () =>
          remove.mutate(
            { comment },
            { onError: (e) => toast({ type: 'error', title: 'Não deu para apagar', description: e.message }) }
          ),
      },
    ]);

  return (
    <Pressable onLongPress={canDelete ? confirm : undefined} delayLongPress={350} className="flex-row gap-3" accessibilityHint={canDelete ? 'Segure para apagar' : undefined}>
      <Pressable onPress={() => comment.user?.username && router.push(`/u/${comment.user.username}` as Href)} accessibilityRole="link" accessibilityLabel={`Perfil de ${name}`}>
        <Avatar source={comment.user?.avatar_url ? { uri: comment.user.avatar_url } : undefined} fallback={name} size="sm" />
      </Pressable>
      <View className="flex-1 gap-1">
        <Text className="text-caption text-fg-muted">
          <Text className="text-caption font-semibold text-fg">{name}</Text>
          {comment.created_at ? `  ${formatRelativeTime(comment.created_at)}` : ''}
        </Text>
        <Text className="text-body-md">{comment.content}</Text>
        <View className="flex-row items-center gap-4">
          <LikeButton
            liked={comment.user_like}
            count={comment.likes_count ?? 0}
            size={16}
            disabled={!currentUserId}
            onPress={() => currentUserId && like.mutate({ target: 'comment', id: comment.id, userId: currentUserId, liked: comment.user_like })}
          />
          {canDelete && (
            <Pressable onPress={confirm} hitSlop={8} accessibilityRole="button" accessibilityLabel="Apagar comentário">
              <Text className="text-caption text-fg-subtle">Apagar</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}
