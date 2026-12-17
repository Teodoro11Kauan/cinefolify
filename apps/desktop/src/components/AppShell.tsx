import { useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Home, Keyboard, ListChecks, LogOut, Monitor, Moon, Search, Settings, Sun, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { springs } from '@/lib/motion';
import { useTheme, type ThemePref } from '@/lib/theme';
import { displayNameOf, useMe } from '@/lib/session';
import { GO_TO, useGlobalShortcuts } from '@/lib/shortcuts';
import { Logotype, Submark, UserAvatar } from './media';
import { Dialog } from './Dialog';
import { Kbd } from './ui';

const NAV = [
  { to: '/', label: 'Feed', icon: Home, keys: ['g', 'f'], end: true },
  { to: '/search', label: 'Buscar', icon: Search, keys: ['/'], end: false },
  { to: '/lists', label: 'Listas', icon: ListChecks, keys: ['g', 'l'], end: false },
  { to: '/profile', label: 'Perfil', icon: User, keys: ['g', 'p'], end: false },
  { to: '/settings', label: 'Ajustes', icon: Settings, keys: ['g', 'a'], end: false },
] as const;

const THEME_NEXT: Record<ThemePref, ThemePref> = { light: 'dark', dark: 'system', system: 'light' };
const THEME_LABEL: Record<ThemePref, string> = { light: 'Tema claro', dark: 'Tema escuro', system: 'Tema do sistema' };

export function AppShell() {
  const [helpOpen, setHelpOpen] = useState(false);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  useGlobalShortcuts(openHelp);
  const location = useLocation();
  const reduced = useReducedMotion();

  return (
    <div className="min-h-screen">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-toast focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground"
      >
        Pular para o conteúdo
      </a>
      <Sidebar onHelp={openHelp} />
      <main id="conteudo" className="ml-[76px] min-h-screen lg:ml-[248px]">
        <motion.div
          key={location.pathname}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          <Outlet />
        </motion.div>
      </main>
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

function Sidebar({ onHelp }: { onHelp: () => void }) {
  const { profile, signOut } = useMe();
  const { pref, setPref } = useTheme();
  const reduced = useReducedMotion();
  const ThemeIcon = pref === 'light' ? Sun : pref === 'dark' ? Moon : Monitor;
  const name = displayNameOf(profile);

  return (
    <aside className="fixed inset-y-0 left-0 z-sticky flex w-[76px] flex-col border-r border-border bg-subtle lg:w-[248px]">
      <Link to="/" className="mx-auto mt-6 block text-fg lg:mx-6" aria-label="Cinefolify, ir para o feed">
        <Logotype className="hidden w-[132px] lg:block" />
        <Submark className="h-9 lg:hidden" />
      </Link>

      <nav aria-label="Principal" className="mt-10 flex-1 px-3">
        <LayoutGroup id="sidebar">
          <ul className="space-y-1">
            {NAV.map(({ to, label, icon: Icon, keys, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  title={label}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-body-sm font-medium transition-colors',
                      'justify-center lg:justify-start',
                      isActive ? 'text-fg' : 'text-fg-muted hover:text-fg'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 rounded-xl bg-bg-elevated shadow-soft"
                          transition={reduced ? { duration: 0 } : springs.snappy}
                        />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="nav-mark"
                          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-accent"
                          transition={reduced ? { duration: 0 } : springs.snappy}
                        />
                      )}
                      <Icon className="relative h-[18px] w-[18px]" aria-hidden />
                      <span className="relative hidden flex-1 lg:inline">{label}</span>
                      <span className="relative hidden items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:inline-flex" aria-hidden>
                        {keys.map((k) => (
                          <Kbd key={k}>{k}</Kbd>
                        ))}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </LayoutGroup>
      </nav>

      <div className="space-y-2 border-t border-border p-3">
        <Link
          to="/profile"
          className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-bg-elevated justify-center lg:justify-start"
          title={name}
        >
          <UserAvatar src={profile?.avatar_url} name={name} size={36} />
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate text-body-sm font-semibold text-fg">{name}</span>
            {profile?.username && <span className="block truncate text-caption text-fg-muted">@{profile.username}</span>}
          </span>
        </Link>
        <div className="flex flex-col items-center gap-1 lg:flex-row">
          <button
            type="button"
            onClick={() => setPref(THEME_NEXT[pref])}
            aria-label={`${THEME_LABEL[pref]}. Trocar tema`}
            title={`${THEME_LABEL[pref]} · clique para trocar`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-bg-elevated hover:text-fg"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onHelp}
            aria-label="Atalhos de teclado"
            title="Atalhos de teclado (?)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-bg-elevated hover:text-fg"
          >
            <Keyboard className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            aria-label="Sair da conta"
            title="Sair"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-bg-elevated hover:text-fg lg:ml-auto"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const rows: { keys: string[]; label: string }[] = [
    { keys: ['/'], label: 'Buscar filmes, séries e pessoas' },
    ...Object.entries(GO_TO).map(([k, v]) => ({ keys: ['g', k], label: `Ir para ${v.label}` })),
    { keys: ['Ctrl', 'B'], label: 'Negrito no editor' },
    { keys: ['Ctrl', 'I'], label: 'Itálico no editor' },
    { keys: ['Ctrl', 'K'], label: 'Link no editor' },
    { keys: ['Ctrl', 'Enter'], label: 'Enviar comentário / publicar' },
    { keys: ['?'], label: 'Abrir esta ajuda' },
  ];
  return (
    <Dialog open={open} onClose={onClose} title="Atalhos de teclado" description="Funcionam fora dos campos de texto." size="sm">
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-4 py-2.5 text-body-sm">
            <span className="text-fg">{r.label}</span>
            <span className="flex items-center gap-1">
              {r.keys.map((k, i) => (
                <span key={k + i} className="flex items-center gap-1">
                  {i > 0 && r.keys[0] === 'g' && <span className="text-caption text-fg-subtle">depois</span>}
                  <Kbd>{k}</Kbd>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
