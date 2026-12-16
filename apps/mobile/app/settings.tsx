import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { authErrorMessage } from '@cinefolify/api/auth-url';
import {
  useCreateRatingCriterion,
  useDeleteAccount,
  useDeleteRatingCriterion,
  useRatingCriteria,
  useUpdateProfile,
  useUpdateRatingCriterion,
  type RatingCriterionRow,
} from '@cinefolify/core/hooks';
import { passwordSchema, passwordStrength, sortCriteria, validationError } from '@cinefolify/core/utils';
import { Avatar, Button, Input, Modal, Segmented, Skeleton, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { ScreenHeader } from '../src/components/bits';
import { StrengthMeter } from '../src/components/AuthShell';
import { useListTransfer } from '../src/lib/listTransfer';
import { displayName, useMe } from '../src/lib/session';

const WEIGHTS = ['0.5', '1', '1.5', '2'] as const;

export default function SettingsScreen() {
  const colors = useThemeColors();
  const { toast } = useToast();
  const { signOut } = useAuth();
  const { user, userId, profile } = useMe();
  const transfer = useListTransfer(userId);
  const updateProfile = useUpdateProfile();
  const router = useRouter();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [criterion, setCriterion] = useState<RatingCriterionRow | 'new' | null>(null);

  const criteria = useRatingCriteria(userId);
  const defs = sortCriteria((criteria.data ?? []).map((c) => ({ ...c, weight: c.weight ?? 1 })));

  const confirmSignOut = () =>
    Alert.alert('Sair da conta?', 'Seus dados continuam salvos. É só entrar de novo.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => signOut() },
    ]);

  const toggleStats = (show: boolean) => {
    if (!userId) return;
    updateProfile.mutate(
      { id: userId, show_stats: show },
      { onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }) }
    );
  };

  const version = Constants.expoConfig?.version ?? '—';

  return (
    <View className="flex-1 bg-bg">
      <ScreenHeader title="Configurações" />
      <ScrollView contentContainerClassName="gap-8 px-5 pb-16 pt-5">
        <View className="flex-row items-center gap-4">
          <Avatar source={profile?.avatar_url ? { uri: profile.avatar_url } : undefined} fallback={displayName(profile)} size="lg" />
          <View className="flex-1">
            <Text className="text-heading-sm">{displayName(profile)}</Text>
            <Text className="text-body-sm text-fg-muted" numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
        </View>

        <Section title="Conta">
          <Row icon="key-outline" label="Trocar senha" onPress={() => setPasswordOpen(true)} />
          <Row
            icon="stats-chart-outline"
            label="Mostrar minha estante no perfil"
            hint="Números e pôsteres do que você assistiu"
            right={
              <Switch
                value={profile?.show_stats !== false}
                onValueChange={toggleStats}
                trackColor={{ true: colors.accent, false: colors['border-strong'] }}
                thumbColor="#F9FBF2"
              />
            }
          />
        </Section>

        <Section title="Critérios de nota" hint="Use na nota por critérios das reviews e da lista. Os padrões valem para todo mundo; os seus só para você.">
          {criteria.isLoading ? (
            <Skeleton height={120} />
          ) : (
            defs.map((c) => (
              <Row
                key={c.id}
                icon={c.user_id ? 'person-outline' : 'ribbon-outline'}
                label={c.name}
                hint={`${c.user_id ? 'Seu' : 'Padrão'} · peso ${c.weight}`}
                onPress={c.user_id ? () => setCriterion(c) : undefined}
              />
            ))
          )}
          <Row icon="add-circle-outline" label="Criar critério" accent onPress={() => setCriterion('new')} />
        </Section>

        <Section title="Sua lista" hint="Um arquivo .json com status, notas, critérios, notas privadas e episódios vistos.">
          <Row
            icon="share-outline"
            label="Exportar lista"
            onPress={transfer.exportList}
            right={transfer.exporting ? <ActivityIndicator color={colors['accent-text']} /> : undefined}
          />
          <Row
            icon="download-outline"
            label="Importar lista"
            hint={transfer.progress ? `Importando ${transfer.progress.done} de ${transfer.progress.total}…` : undefined}
            onPress={transfer.importing ? undefined : transfer.importList}
            right={transfer.importing ? <ActivityIndicator color={colors['accent-text']} /> : undefined}
          />
          {transfer.failed.length > 0 && (
            <View className="gap-1 rounded-xl bg-warning-light p-3">
              <Text className="text-body-sm font-semibold">Ficaram de fora:</Text>
              {transfer.failed.slice(0, 8).map((f, i) => (
                <Text key={i} className="text-caption">
                  {f.title}: {f.reason}
                </Text>
              ))}
            </View>
          )}
        </Section>

        <Section title="Sobre">
          <Row icon="film-outline" label="Dados de filmes e séries" hint="TMDB. Este produto usa a API do TMDB, mas não é endossado por ela." onPress={() => Linking.openURL('https://www.themoviedb.org')} />
          <Row icon="shield-checkmark-outline" label="Política de privacidade" onPress={() => router.push('/legal/privacidade' as Href)} />
          <Row icon="document-text-outline" label="Termos de uso" onPress={() => router.push('/legal/termos' as Href)} />
          <Row icon="information-circle-outline" label={`Versão ${version}`} />
        </Section>

        <Button variant="outline" onPress={confirmSignOut} textClassName="text-error" icon={<Ionicons name="log-out-outline" size={18} color={colors.error} />}>
          Sair da conta
        </Button>

        <Pressable onPress={() => setDeleteOpen(true)} className="items-center py-2 active:opacity-60" accessibilityRole="button">
          <Text className="text-body-sm text-fg-muted underline">Excluir minha conta</Text>
        </Pressable>
      </ScrollView>

      <PasswordSheet visible={passwordOpen} onClose={() => setPasswordOpen(false)} />
      {userId && <DeleteAccountSheet visible={deleteOpen} onClose={() => setDeleteOpen(false)} userId={userId} onExport={transfer.exportList} />}
      {userId && <CriterionSheet userId={userId} value={criterion} onClose={() => setCriterion(null)} nextOrder={defs.length + 1} />}
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="text-caption font-semibold uppercase tracking-widest text-fg-subtle">{title}</Text>
      {hint ? <Text className="text-caption text-fg-muted">{hint}</Text> : null}
      <View className="overflow-hidden rounded-2xl border border-border bg-bg-elevated">{children}</View>
    </View>
  );
}

function Row({
  icon,
  label,
  hint,
  onPress,
  right,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress?: () => void;
  right?: ReactNode;
  accent?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="min-h-[56px] flex-row items-center gap-3 border-b border-border-subtle px-4 py-3 active:bg-bg-subtle"
      accessibilityRole={onPress ? 'button' : 'text'}
    >
      <Ionicons name={icon} size={20} color={accent ? colors['accent-text'] : colors['fg-muted']} />
      <View className="flex-1">
        <Text className={accent ? 'text-body-md font-semibold text-accent-text' : 'text-body-md'}>{label}</Text>
        {hint ? <Text className="text-caption text-fg-muted">{hint}</Text> : null}
      </View>
      {right ?? (onPress && !accent ? <Ionicons name="chevron-forward" size={18} color={colors['fg-subtle']} /> : null)}
    </Pressable>
  );
}

function PasswordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { updatePassword } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const close = () => {
    setPassword('');
    setConfirm('');
    setError(null);
    onClose();
  };

  const save = async () => {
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
    toast({ type: 'success', title: 'Senha trocada' });
    close();
  };

  return (
    <Modal
      visible={visible}
      onClose={close}
      title="Trocar senha"
      description="Entrou com Google? Isso cria uma senha para entrar também por email."
      footer={
        <Button className="flex-1" onPress={save} loading={loading}>
          Salvar senha
        </Button>
      }
    >
      <View className="gap-4">
        <View className="gap-2">
          <Input label="Nova senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password-new" textContentType="newPassword" />
          <StrengthMeter score={passwordStrength(password)} />
        </View>
        <Input label="Repita a senha" value={confirm} onChangeText={setConfirm} secureTextEntry error={error ?? undefined} autoComplete="password-new" textContentType="newPassword" />
      </View>
    </Modal>
  );
}

function CriterionSheet({
  userId,
  value,
  onClose,
  nextOrder,
}: {
  userId: string;
  value: RatingCriterionRow | 'new' | null;
  onClose: () => void;
  nextOrder: number;
}) {
  const { toast } = useToast();
  const create = useCreateRatingCriterion();
  const update = useUpdateRatingCriterion();
  const remove = useDeleteRatingCriterion();
  const editing = value && value !== 'new' ? value : null;
  const [name, setName] = useState('');
  const [weight, setWeight] = useState<(typeof WEIGHTS)[number]>('1');
  const [error, setError] = useState<string | null>(null);
  const [openedFor, setOpenedFor] = useState<string | null>(null);

  // Preenche ao abrir (por id; "new" limpa)
  const key = value === 'new' ? 'new' : editing?.id ?? null;
  if (key !== openedFor) {
    setOpenedFor(key);
    setName(editing?.name ?? '');
    const w = String(editing?.weight ?? 1);
    setWeight((WEIGHTS as readonly string[]).includes(w) ? (w as (typeof WEIGHTS)[number]) : '1');
    setError(null);
  }

  const save = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Dê um nome com pelo menos 2 letras.');
      return;
    }
    const opts = {
      onSuccess: () => {
        toast({ type: 'success' as const, title: editing ? 'Critério salvo' : 'Critério criado' });
        onClose();
      },
      onError: (e: Error) => setError(/duplicate|unique/i.test(e.message) ? 'Você já tem um critério com esse nome.' : e.message),
    };
    if (editing) update.mutate({ id: editing.id, name: trimmed, weight: Number(weight) }, opts);
    else create.mutate({ user_id: userId, name: trimmed, weight: Number(weight), sort_order: nextOrder }, opts);
  };

  const confirmDelete = () =>
    editing &&
    Alert.alert(`Apagar "${editing.name}"?`, 'As notas já dadas com ele continuam nas reviews.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () =>
          remove.mutate(editing.id, {
            onSuccess: () => {
              toast({ type: 'success', title: 'Critério apagado' });
              onClose();
            },
            onError: (e) => toast({ type: 'error', title: 'Não deu para apagar', description: e.message }),
          }),
      },
    ]);

  return (
    <Modal
      visible={!!value}
      onClose={onClose}
      title={editing ? 'Editar critério' : 'Novo critério'}
      description="Ex.: Trilha sonora, Fotografia, Vontade de rever."
      footer={
        <>
          {editing ? (
            <Button variant="ghost" onPress={confirmDelete} loading={remove.isPending} textClassName="text-error">
              Apagar
            </Button>
          ) : null}
          <Button className="flex-1" onPress={save} loading={create.isPending || update.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <View className="gap-5">
        <Input label="Nome" value={name} onChangeText={setName} maxLength={40} error={error ?? undefined} autoFocus={!editing} />
        <View className="gap-2">
          <Text className="text-body-sm font-medium">Peso na média</Text>
          <Segmented value={weight} onChange={setWeight} options={WEIGHTS.map((w) => ({ value: w, label: `${w.replace('.', ',')}×` }))} accessibilityLabel="Peso" />
          <Text className="text-caption text-fg-muted">Peso 2 conta o dobro de um critério com peso 1.</Text>
        </View>
      </View>
    </Modal>
  );
}

const DELETE_WORD = 'EXCLUIR';

/** Exclusão da conta: explica o que some, sugere exportar antes e pede a palavra. */
function DeleteAccountSheet({ visible, onClose, userId, onExport }: { visible: boolean; onClose: () => void; userId: string; onExport: () => void }) {
  const colors = useThemeColors();
  const { toast } = useToast();
  const remove = useDeleteAccount();
  const [typed, setTyped] = useState('');
  const ready = typed.trim().toUpperCase() === DELETE_WORD;

  const close = () => {
    setTyped('');
    onClose();
  };
  const confirm = () =>
    remove.mutate(
      { userId },
      {
        // Sem sessão, o AuthGate leva para o login sozinho
        onSuccess: () => toast({ type: 'success', title: 'Conta excluída', description: 'Seus dados foram apagados. Obrigado por ter usado o Cinefolify.' }),
        onError: (e) => toast({ type: 'error', title: 'Não deu para excluir a conta', description: e.message }),
      }
    );

  return (
    <Modal
      visible={visible}
      onClose={close}
      title="Excluir conta"
      description="Apaga a conta e tudo o que é seu: lista, notas, reviews, teorias, comentários, curtidas e seguidores. Não dá para desfazer."
      footer={
        <View className="gap-2">
          <Button
            onPress={confirm}
            disabled={!ready}
            loading={remove.isPending}
            variant="destructive"
            icon={<Ionicons name="trash-outline" size={18} color={colors['error-foreground']} />}
          >
            Excluir para sempre
          </Button>
          <Button variant="ghost" onPress={close}>
            Cancelar
          </Button>
        </View>
      }
    >
      <View className="gap-4">
        <Pressable onPress={onExport} className="flex-row items-center gap-2 rounded-xl bg-bg-subtle p-3 active:opacity-70" accessibilityRole="button">
          <Ionicons name="share-outline" size={18} color={colors['accent-text']} />
          <Text className="flex-1 text-body-sm">Quer guardar sua lista? Exporte antes de excluir.</Text>
        </Pressable>
        <Input
          label={`Digite ${DELETE_WORD} para confirmar`}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder={DELETE_WORD}
        />
      </View>
    </Modal>
  );
}
