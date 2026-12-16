import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCompleteOnboarding, useTMDBMovieGenres, useTMDBTVGenres } from '@cinefolify/core/hooks';
import { useToast } from '@cinefolify/ui';
import { AvatarPicker } from '@/components/AvatarPicker';
import { Logotype } from '@/components/media';
import { UsernameField, useUsernameCheck } from '@/components/UsernameField';
import { Button, Chip, Field, Input, Skeleton, Textarea } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { cn } from '@/lib/utils';

const BIO_MAX = 280;

export default function OnboardingPage() {
  const { userId, profile, signOut } = useMe();
  const navigate = useNavigate();
  const { toast } = useToast();
  const complete = useCompleteOnboarding();
  const { reduced } = useMotionPresets();

  const [step, setStep] = useState<0 | 1>(0);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [genres, setGenres] = useState<number[]>(profile?.favorite_genres ?? []);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const check = useUsernameCheck(username, userId);

  const movieGenres = useTMDBMovieGenres();
  const tvGenres = useTMDBTVGenres();
  const allGenres = useMemo(() => {
    const map = new Map<number, string>();
    for (const g of [...(movieGenres.data?.genres ?? []), ...(tvGenres.data?.genres ?? [])]) map.set(g.id, g.name);
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [movieGenres.data, tvGenres.data]);

  if (!userId) return null;

  const toggleGenre = (id: number) => setGenres((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));

  const next = () => {
    if (!check.ok) {
      setUsernameError(check.formatError ?? (check.status === 'taken' ? 'Esse nome de usuário já tem dono.' : 'Espere a checagem terminar.'));
      return;
    }
    setUsernameError(null);
    setStep(1);
  };

  const finish = () => {
    complete.mutate(
      { userId, username, displayName: displayName || username, bio, favoriteGenres: genres },
      {
        onSuccess: () => {
          toast({ type: 'success', title: 'Tudo pronto', description: 'Comece buscando algo que você viu.' });
          navigate('/', { replace: true });
        },
        onError: (e) => {
          const code = (e as { code?: string }).code;
          if (code === '23505') {
            setStep(0);
            setUsernameError('Alguém pegou esse nome agora há pouco. Escolha outro.');
          } else {
            toast({ type: 'error', title: 'Não deu para salvar', description: e.message });
          }
        },
      }
    );
  };

  const slide = reduced
    ? {}
    : {
        initial: { opacity: 0, x: 24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -24 },
        transition: springs.gentle,
      };

  return (
    <div className="min-h-screen bg-bg">
      <header className="flex items-center justify-between px-8 py-6 lg:px-16">
        <span className="w-32 text-fg">
          <Logotype />
        </span>
        <button type="button" onClick={() => signOut()} className="text-body-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline">
          Sair
        </button>
      </header>

      <main className="grid gap-12 px-8 pb-20 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:px-16 lg:pt-12">
        <div className="max-w-sm">
          <p className="overline">Passo {step + 1} de 2</p>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {[0, 1].map((i) => (
              <span key={i} className={cn('h-1.5 w-12 rounded-full transition-colors duration-300', i <= step ? 'bg-accent' : 'bg-subtle')} />
            ))}
          </div>
          <h1 className="mt-8 text-display-md font-bold text-fg">{step === 0 ? 'Como te chamam por aqui?' : 'Do que você gosta de ver?'}</h1>
          <p className="mt-4 text-body-md text-fg-muted">
            {step === 0
              ? 'Seu @ aparece nas reviews e teorias. Dá para trocar depois, em Ajustes.'
              : 'Os gêneros ajudam a montar sugestões. Escolha quantos quiser, ou pule.'}
          </p>
        </div>

        <div className="max-w-xl">
          <AnimatePresence mode="wait" initial={false}>
            {step === 0 ? (
              <motion.div key="step-0" {...slide} className="space-y-6">
                <AvatarPicker userId={userId} src={profile?.avatar_url} name={displayNameOf({ display_name: displayName, username })} />
                <Field label="Nome" htmlFor="ob-name" hint="Como você quer aparecer. Pode ser apelido.">
                  <Input id="ob-name" value={displayName} onChange={(e) => setDisplayName(e.target.value.slice(0, 60))} autoComplete="name" autoFocus />
                </Field>
                <UsernameField
                  id="ob-username"
                  value={username}
                  onChange={(v) => {
                    setUsername(v);
                    setUsernameError(null);
                  }}
                  check={check}
                  error={usernameError}
                />
                <div className="flex justify-end">
                  <Button size="lg" onClick={next} icon={<ArrowRight className="h-4 w-4" />} className="flex-row-reverse">
                    Continuar
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="step-1" {...slide} className="space-y-8">
                <fieldset>
                  <legend className="mb-3 text-body-sm font-medium text-fg">
                    Gêneros favoritos {genres.length > 0 && <span className="text-fg-muted">({genres.length})</span>}
                  </legend>
                  {movieGenres.isLoading || tvGenres.isLoading ? (
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: 14 }, (_, i) => (
                        <div key={i} style={{ width: 64 + (i % 4) * 20 }}>
                          <Skeleton className="h-9 rounded-full" />
                        </div>
                      ))}
                    </div>
                  ) : allGenres.length === 0 ? (
                    <p className="text-body-sm text-fg-muted">Não deu para carregar os gêneros agora. Você pode escolher depois.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {allGenres.map((g) => (
                        <Chip key={g.id} selected={genres.includes(g.id)} onClick={() => toggleGenre(g.id)}>
                          {g.name}
                        </Chip>
                      ))}
                    </div>
                  )}
                </fieldset>

                <Field label="Bio" htmlFor="ob-bio" hint={`${bio.length}/${BIO_MAX} · opcional`}>
                  <Textarea
                    id="ob-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                    placeholder="Ex.: maratono série coreana e defendo final aberto."
                    rows={3}
                  />
                </Field>

                <div className="flex items-center justify-between">
                  <Button variant="ghost" onClick={() => setStep(0)} icon={<ArrowLeft className="h-4 w-4" />}>
                    Voltar
                  </Button>
                  <Button size="lg" onClick={finish} loading={complete.isPending}>
                    Começar a usar
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
