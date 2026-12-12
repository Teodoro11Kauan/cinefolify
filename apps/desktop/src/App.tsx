import { BrowserRouter, Routes, Route, Link, NavLink as RRNavLink, Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { Toast } from '@cinefolify/ui';
import { cn } from '@cinefolify/core/utils';
import { Home, Search, List, User, LogOut, type LucideIcon } from 'lucide-react';
import logotype from './assets/brand/logotype.svg?raw';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

// Placeholder pages - will be replaced with actual implementations
function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-md font-bold text-fg">Cinefolify</h1>
          <p className="text-fg-muted mt-2">Entre na sua conta</p>
        </div>
        <div className="card p-6">
          <form className="space-y-4">
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Email</label>
              <input type="email" className="input" placeholder="seu@email.com" />
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Senha</label>
              <input type="password" className="input" placeholder="••••••••" />
            </div>
            <button className="btn-primary w-full mt-2">Entrar</button>
          </form>
          <p className="text-center text-body-sm text-fg-muted mt-6">
            Não tem conta? <a href="/register" className="text-accent-text hover:underline">Cadastre-se</a>
          </p>
        </div>
      </div>
    </div>
  );
}

function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-md font-bold text-fg">Cinefolify</h1>
          <p className="text-fg-muted mt-2">Crie sua conta</p>
        </div>
        <div className="card p-6">
          <form className="space-y-4">
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Nome de usuário</label>
              <input type="text" className="input" placeholder="@usuario" />
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Email</label>
              <input type="email" className="input" placeholder="seu@email.com" />
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Senha</label>
              <input type="password" className="input" placeholder="•••••••• (mín. 8)" />
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-1.5">Confirmar senha</label>
              <input type="password" className="input" placeholder="••••••••" />
            </div>
            <button className="btn-primary w-full mt-2">Criar conta</button>
          </form>
          <p className="text-center text-body-sm text-fg-muted mt-6">
            Já tem conta? <a href="/login" className="text-accent-text hover:underline">Entre</a>
          </p>
        </div>
      </div>
    </div>
  );
}

function MainLayout() {
  return (
    <div className="flex h-screen bg-bg">
      <aside className="w-64 bg-bg-elevated border-r border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <Link to="/feed" aria-label="Cinefolify, ir para o feed" className="block w-28 text-fg">
            {/* SVG em linha com fill=currentColor: segue o tema claro/escuro */}
            <span className="block [&>svg]:w-full [&>svg]:h-auto" dangerouslySetInnerHTML={{ __html: logotype }} />
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <NavLink to="/feed" icon={Home} label="Feed" />
          <NavLink to="/search" icon={Search} label="Buscar" />
          <NavLink to="/lists" icon={List} label="Minhas Listas" />
          <NavLink to="/profile" icon={User} label="Perfil" />
        </nav>
        <div className="p-4 border-t border-border">
          <button className="btn-secondary w-full justify-start gap-2">
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

function NavLink({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <RRNavLink
      to={to}
      className={({ isActive }) => cn(
        'flex items-center gap-3 px-3 py-2 rounded-lg text-body-md transition-colors',
        isActive ? 'bg-accent/10 text-accent-text font-medium' : 'text-fg-muted hover:bg-subtle hover:text-fg'
      )}
    >
      <Icon size={20} color="currentColor" />
      {label}
    </RRNavLink>
  );
}

// Placeholder pages
function FeedPage() { return <PageTitle title="Feed" />; }
function SearchPage() { return <PageTitle title="Buscar" />; }
function ListsPage() { return <PageTitle title="Minhas Listas" />; }
function ProfilePage() { return <PageTitle title="Perfil" />; }

function PageTitle({ title }: { title: string }) {
  return (
    <div className="p-8">
      <h1 className="text-display-md font-bold text-fg">{title}</h1>
      <p className="text-fg-muted mt-2">Em desenvolvimento...</p>
    </div>
  );
}

export default App;