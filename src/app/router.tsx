import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { PageLoader } from '@/components/ui/Spinner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RequireAuth, RequireRole, RoleHomeRedirect } from './guards';
import { ModuleStub } from '@/pages/common/ModuleStub';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const ServicesPage = lazy(() => import('@/pages/admin/ServicesPage'));
const ProfessionalsPage = lazy(() => import('@/pages/admin/ProfessionalsPage'));
const ClientsPage = lazy(() => import('@/pages/shared/ClientsPage'));
const ClientHome = lazy(() => import('@/pages/client/ClientHome'));
const BookingPage = lazy(() => import('@/pages/client/BookingPage'));

/** Rota raiz: landing para visitantes, home do papel para autenticados. */
function IndexRoute() {
  const { session, initializing } = useAuth();
  if (initializing) return <PageLoader />;
  return session ? <RoleHomeRedirect /> : <LandingPage />;
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* público */}
        <Route path="/" element={<IndexRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />

        {/* autenticado */}
        <Route element={<RequireAuth />}>
          {/* ADMIN */}
          <Route element={<RequireRole allow={['admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/agenda" element={<ModuleStub title="Agenda" subtitle="Visão administrativa da agenda." />} />
              <Route path="/admin/clientes" element={<ClientsPage />} />
              <Route path="/admin/profissionais" element={<ProfessionalsPage />} />
              <Route path="/admin/servicos" element={<ServicesPage />} />
              <Route path="/admin/filiais" element={<ModuleStub title="Filiais" />} />
              <Route path="/admin/planos" element={<ModuleStub title="Planos e assinaturas" />} />
              <Route path="/admin/configuracoes" element={<ModuleStub title="Configurações" />} />
            </Route>
          </Route>

          {/* SECRETARIA (admin também acessa) */}
          <Route element={<RequireRole allow={['secretaria', 'admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/agenda" element={<ModuleStub title="Agenda" subtitle="Agenda profissional da filial." note="A agenda interativa (dia/semana/mês) será entregue na próxima etapa." />} />
              <Route path="/agenda/clientes" element={<ClientsPage />} />
              <Route path="/agenda/pagamentos" element={<ModuleStub title="Pagamentos" />} />
            </Route>
          </Route>

          {/* CLIENTE */}
          <Route element={<RequireRole allow={['cliente']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/app" element={<ClientHome />} />
              <Route path="/app/agendar" element={<BookingPage />} />
              <Route path="/app/historico" element={<ClientHome />} />
              <Route path="/app/plano" element={<ModuleStub title="Meu plano" />} />
              <Route path="/app/perfil" element={<ModuleStub title="Perfil" />} />
            </Route>
          </Route>
        </Route>

        {/* fallback */}
        <Route path="*" element={<ModuleStub title="Página não encontrada" note="A rota acessada não existe." />} />
      </Routes>
    </Suspense>
  );
}
