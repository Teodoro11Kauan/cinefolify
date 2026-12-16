import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { KeyRound, Lock, LogOut, Monitor, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import {
  useCreateRatingCriterion,
  useDeleteAccount,
  useDeleteRatingCriterion,
  useRatingCriteria,
  useUpdateRatingCriterion,
  type RatingCriterionRow,
} from '@cinefolify/core/hooks';
import { sortCriteria } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { ConfirmDialog, Dialog } from '@/components/Dialog';
import { Page, PageHeader } from '@/components/layout';
import { ExportListButton, ImportListButton } from '@/components/ListTransfer';
import { Button, ErrorNote, IconButton, Input, Segmented, Select, Skeleton } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { useMe } from '@/lib/session';
import { useTheme, type ThemePref } from '@/lib/theme';
import { formatScore } from '@/lib/utils';

const WEIGHTS = [0.5, 1, 1.5, 2, 2.5, 3];

export default function SettingsPage() {
  const { pref, setPref } = useTheme();
  const { user, signOut } = useMe();
  return (
    <Page>
      <PageHeader overline="Ajustes" title="Do seu jeito" description="Tema, critérios de nota, seus dados e a conta." />

      <div className="space-y-14">
        <Section title="Aparência" description="O tema do sistema segue o claro/escuro do Windows.">
          <Segmented<ThemePref>
            label="Tema"
            value={pref}
            onChange={setPref}
            options={[
              { value: 'light', label: <><Sun className="h-4 w-4" aria-hidden /> Claro</> },
              { value: 'dark', label: <><Moon className="h-4 w-4" aria-hidden /> Escuro</> },
              { value: 'system', label: <><Monitor className="h-4 w-4" aria-hidden /> Sistema</> },
            ]}
          />
        </Section>

        <Section
          title="Critérios de nota"
          description="Use critérios para avaliar por partes. A nota final é a média ponderada: peso 2 conta o dobro de peso 1."
        >
          <CriteriaManager />
        </Section>

        <Section title="Seus dados" description="Exporte as listas em JSON (vale como backup) ou importe um arquivo exportado aqui ou no celular.">
          <div className="flex flex-wrap gap-2">
            <ExportListButton />
            <ImportListButton />
          </div>
        </Section>

        <Section title="Conta">
          <div className="space-y-4">
            {user?.email && (
              <p className="text-body-sm text-fg-muted">
                Entrou como <span className="font-medium text-fg">{user.email}</span>
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Link to="/auth/reset" className="btn-secondary h-10 px-4 text-body-sm">
                <KeyRound className="h-4 w-4" aria-hidden />
                Trocar senha
              </Link>
              <Button variant="ghost" icon={<LogOut className="h-4 w-4" />} onClick={() => signOut()}>
                Sair da conta
              </Button>
            </div>
          </div>
        </Section>

        <Section title="Sobre" description="Dados de filmes e séries: TMDB. Este produto usa a API do TMDB, mas não é endossado por ela.">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-body-sm">
            <Link to="/legal/privacidade" className="link font-medium">
              Política de privacidade
            </Link>
            <Link to="/legal/termos" className="link font-medium">
              Termos de uso
            </Link>
            <span className="text-fg-muted">Versão {__APP_VERSION__}</span>
          </div>
        </Section>

        <Section title="Excluir conta" description="Apaga a conta e tudo o que é seu. Não dá para desfazer.">
          <DeleteAccount />
        </Section>
      </div>
    </Page>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-border pt-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div>
        <h2 className="text-heading-md text-fg">{title}</h2>
        {description && <p className="mt-2 text-body-sm text-fg-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function CriteriaManager() {
  const { userId } = useMe();
  const { toast } = useToast();
  const q = useRatingCriteria(userId);
  const create = useCreateRatingCriterion();
  const remove = useDeleteRatingCriterion();
  const { listItem, reduced } = useMotionPresets();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(1);
  const [toDelete, setToDelete] = useState<RatingCriterionRow | null>(null);

  const all = sortCriteria(q.data ?? []);
  const globals = all.filter((c) => !c.user_id);
  const mine = all.filter((c) => c.user_id === userId);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || !userId) return;
    if (all.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      toast({ type: 'info', title: 'Esse critério já existe' });
      return;
    }
    create.mutate(
      { name: clean, weight, user_id: userId, sort_order: 100 + mine.length },
      {
        onSuccess: () => {
          setName('');
          setWeight(1);
        },
        onError: (err) => toast({ type: 'error', title: 'Não deu para criar', description: err.message }),
      }
    );
  };

  if (q.isLoading) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="overline mb-3">Seus critérios</h3>
        {mine.length === 0 ? (
          <p className="text-body-sm text-fg-muted">Nenhum ainda. Crie um abaixo, como “Trilha sonora” ou “Final”.</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-bg-elevated">
            <AnimatePresence initial={false}>
              {mine.map((c) => (
                <motion.li
                  key={c.id}
                  variants={listItem}
                  initial="hidden"
                  animate="show"
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -12, transition: springs.snappy }}
                >
                  <CriterionRow criterion={c} onDelete={() => setToDelete(c)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        <form onSubmit={add} className="mt-4 flex flex-wrap items-end gap-2">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="new-criterion" className="mb-1.5 block text-body-sm font-medium text-fg">
              Novo critério
            </label>
            <Input id="new-criterion" value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder="Ex.: Trilha sonora" />
          </div>
          <div>
            <label htmlFor="new-weight" className="mb-1.5 block text-body-sm font-medium text-fg">
              Peso
            </label>
            <Select id="new-weight" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="w-24">
              {WEIGHTS.map((w) => (
                <option key={w} value={w}>
                  ×{formatScore(w)}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" icon={<Plus className="h-4 w-4" />} loading={create.isPending} disabled={!name.trim()}>
            Adicionar
          </Button>
        </form>
      </div>

      {globals.length > 0 && (
        <div>
          <h3 className="overline mb-3">Do Cinefolify</h3>
          <ul className="flex flex-wrap gap-2">
            {globals.map((c) => (
              <li key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1.5 text-body-sm text-fg" title="Critério padrão: não dá para editar">
                <Lock className="h-3 w-3 text-fg-muted" aria-hidden />
                {c.name}
                {Number(c.weight ?? 1) !== 1 && <span className="text-caption text-fg-muted">×{formatScore(Number(c.weight))}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        destructive
        loading={remove.isPending}
        title={`Apagar “${toDelete?.name ?? ''}”?`}
        description="Reviews antigas guardam a nota que já tinham. O critério só some das próximas avaliações."
        confirmLabel="Apagar"
        onConfirm={() => {
          if (!toDelete) return;
          remove.mutate(toDelete.id, {
            onSuccess: () => setToDelete(null),
            onError: (err) => toast({ type: 'error', title: 'Não deu para apagar', description: err.message }),
          });
        }}
      />
    </div>
  );
}

function CriterionRow({ criterion, onDelete }: { criterion: RatingCriterionRow; onDelete: () => void }) {
  const update = useUpdateRatingCriterion();
  const { toast } = useToast();
  const [name, setName] = useState(criterion.name);
  const [weight, setWeight] = useState(Number(criterion.weight ?? 1));
  const dirty = name.trim() !== criterion.name || weight !== Number(criterion.weight ?? 1);

  const save = () => {
    if (!name.trim()) return setName(criterion.name);
    update.mutate(
      { id: criterion.id, name: name.trim(), weight },
      {
        onSuccess: () => toast({ type: 'success', title: 'Critério salvo' }),
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
      <Input
        aria-label="Nome do critério"
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 40))}
        onKeyDown={(e) => e.key === 'Enter' && dirty && save()}
        className="h-9 min-w-[160px] flex-1 py-1"
      />
      <Select aria-label="Peso" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="h-9 w-24">
        {WEIGHTS.map((w) => (
          <option key={w} value={w}>
            ×{formatScore(w)}
          </option>
        ))}
      </Select>
      {dirty && (
        <Button size="sm" onClick={save} loading={update.isPending}>
          Salvar
        </Button>
      )}
      <IconButton label={`Apagar ${criterion.name}`} size="sm" onClick={onDelete}>
        <Trash2 className="h-4 w-4" />
      </IconButton>
    </div>
  );
}

const DELETE_WORD = 'EXCLUIR';

function DeleteAccount() {
  const { userId } = useMe();
  const { toast } = useToast();
  const remove = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const ready = typed.trim().toUpperCase() === DELETE_WORD;

  const close = () => {
    setTyped('');
    setOpen(false);
  };
  const confirm = (e?: FormEvent) => {
    e?.preventDefault();
    if (!userId || !ready) return;
    remove.mutate(
      { userId },
      {
        // Sem sessão, o RequireAuth leva para o login
        onSuccess: () => toast({ type: 'success', title: 'Conta excluída', description: 'Seus dados foram apagados. Obrigado por ter usado o Cinefolify.' }),
        onError: (err) => toast({ type: 'error', title: 'Não deu para excluir a conta', description: err.message }),
      }
    );
  };

  return (
    <>
      <p className="max-w-prose text-body-sm text-fg-muted">
        Some tudo: lista, notas, reviews, teorias, comentários, curtidas, seguidores e a foto de perfil. Se quiser guardar a lista, exporte antes em &ldquo;Seus dados&rdquo;.
      </p>
      <Button variant="destructive" className="mt-4" icon={<Trash2 className="h-4 w-4" />} onClick={() => setOpen(true)}>
        Excluir minha conta
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title="Excluir conta para sempre?"
        description="Apaga a conta e tudo o que é seu. Não dá para desfazer."
        dismissable={!remove.isPending}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={remove.isPending}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => confirm()} disabled={!ready} loading={remove.isPending} icon={<Trash2 className="h-4 w-4" />}>
              Excluir para sempre
            </Button>
          </>
        }
      >
        <form onSubmit={confirm}>
          <label className="block text-body-sm font-medium text-fg" htmlFor="delete-confirm">
            Digite {DELETE_WORD} para confirmar
          </label>
          <Input id="delete-confirm" className="mt-2" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={DELETE_WORD} autoComplete="off" autoFocus />
        </form>
      </Dialog>
    </>
  );
}
