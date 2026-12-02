import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { PageLoader } from '@/components/ui/Spinner';
import type { AppRole } from '@/types/models';

/** Caminho inicial de cada papel. */
export const HOME_BY_ROLE: Record<AppRole, string> = {
  admin: '/admin',
  secretaria: '/agenda',
  cliente: '/app',
};

/** Exige sessão autenticada. */
export function RequireAuth() {
  const { session, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <PageLoader />;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Exige que o papel do usuário esteja na lista permitida. */
export function RequireRole({ allow }: { allow: AppRole[] }) {
  const { role, initializing, loading } = useAuth();

  if (initializing || loading || !role) return <PageLoader />;
  if (!allow.includes(role)) return <Navigate to={HOME_BY_ROLE[role]} replace />;
  return <Outlet />;
}

/** Redireciona o usuário autenticado para a home do seu papel. */
export function RoleHomeRedirect() {
  const { role, initializing, loading } = useAuth();
  if (initializing || loading) return <PageLoader />;
  if (!role) return <Navigate to="/login" replace />;
  return <Navigate to={HOME_BY_ROLE[role]} replace />;
}
