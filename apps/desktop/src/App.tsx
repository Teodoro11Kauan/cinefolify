import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration, useLocation, useNavigate, type Location } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { Button, FullScreenLoader } from '@/components/ui';
import { useMe } from '@/lib/session';
import AuthCallbackPage from '@/pages/auth/AuthCallback';
import ForgotPage from '@/pages/auth/Forgot';
import LoginPage from '@/pages/auth/Login';
import RegisterPage from '@/pages/auth/Register';
import ResetPasswordPage from '@/pages/auth/ResetPassword';
import FeedPage from '@/pages/Feed';
import LegalPage from '@/pages/Legal';
import ListsPage from '@/pages/Lists';
import NotFoundPage from '@/pages/NotFound';
import OnboardingPage from '@/pages/Onboarding';
import ProfilePage from '@/pages/Profile';
import ReviewDetailPage from '@/pages/ReviewDetail';
import ReviewEditorPage from '@/pages/ReviewEditor';
import SearchPage from '@/pages/Search';
import SettingsPage from '@/pages/Settings';
import TheoryDetailPage from '@/pages/TheoryDetail';
import TheoryNewPage from '@/pages/TheoryNew';
import TitlePage from '@/pages/Title';

/** Raiz: rolagem restaurada por rota e desvio para a troca de senha quando o link de recuperação chega. */
function Root() {
  const { passwordRecovery } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (passwordRecovery && location.pathname !== '/auth/reset') navigate('/auth/reset', { replace: true });
  }, [passwordRecovery, location.pathname, navigate]);
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  );
}

/** Telas de conta: quem já entrou vai direto para o app (ou para onde estava indo). */
function PublicOnly() {
  const { user, loading } = useMe();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (user) {
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from ? `${from.pathname}${from.search}${from.hash}` : '/'} replace />;
  }
  return <Outlet />;
}

/**
 * Rotas protegidas. Sem sessão → /login. Com sessão mas sem onboarding → /onboarding.
 * `onboarded_at` só existe depois da migration da Sprint 1: sem a coluna, não força o onboarding.
 */
function RequireAuth() {
  const { user, loading, profile, profileQuery, signOut } = useMe();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (profileQuery.isLoading) return <FullScreenLoader label="Carregando seu perfil" />;
  if (profileQuery.error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-6">
        <div className="max-w-md space-y-4">
          <h1 className="text-display-sm font-bold text-fg">Não deu para abrir seu perfil</h1>
          <p className="text-body-md text-fg-muted">
            {profileQuery.error ? 'O servidor não respondeu como esperado. Confira a internet e tente de novo.' : 'Sua conta existe, mas o perfil não foi criado. Saia e entre de novo.'}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => profileQuery.refetch()}>Tentar de novo</Button>
            <Button variant="ghost" onClick={() => signOut()}>
              Sair
            </Button>
          </div>
        </div>
      </div>
    );
  }
  const needsOnboarding = 'onboarded_at' in profile && !profile.onboarded_at;
  const atOnboarding = location.pathname === '/onboarding';
  if (needsOnboarding && !atOnboarding) return <Navigate to="/onboarding" replace />;
  if (!needsOnboarding && atOnboarding) return <Navigate to="/" replace />;
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Root />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot', element: <ForgotPage /> },
        ],
      },
      { path: 'auth/reset', element: <ResetPasswordPage /> },
      { path: 'auth/callback', element: <AuthCallbackPage /> },
      { path: 'legal/:doc', element: <LegalPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: 'onboarding', element: <OnboardingPage /> },
          {
            element: <AppShell />,
            children: [
              { index: true, element: <FeedPage /> },
              { path: 'feed', element: <Navigate to="/" replace /> },
              { path: 'search', element: <SearchPage /> },
              { path: 'title/:id', element: <TitlePage /> },
              { path: 'review/new', element: <ReviewEditorPage /> },
              { path: 'review/:id', element: <ReviewDetailPage /> },
              { path: 'review/:id/edit', element: <ReviewEditorPage /> },
              { path: 'theory/new', element: <TheoryNewPage /> },
              { path: 'theory/:id', element: <TheoryDetailPage /> },
              { path: 'lists', element: <ListsPage /> },
              { path: 'profile', element: <ProfilePage /> },
              { path: 'u/:username', element: <ProfilePage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
