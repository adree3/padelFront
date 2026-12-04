import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { AgendaPage } from '@/pages/agenda/AgendaPage';
import { AlumnoDetailPage } from '@/pages/alumnos/AlumnoDetailPage';
import { AlumnosPage } from '@/pages/alumnos/AlumnosPage';
import { CalendarioPage } from '@/pages/calendario/CalendarioPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { FinanzasPage } from '@/pages/finanzas/FinanzasPage';
import { InstalacionesPage } from '@/pages/instalaciones/InstalacionesPage';
import { ServiciosPage } from '@/pages/servicios/ServiciosPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster richColors position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="calendario" element={<CalendarioPage />} />
              <Route path="agenda" element={<AgendaPage />} />
              <Route path="alumnos" element={<AlumnosPage />} />
              <Route path="alumnos/:uuid" element={<AlumnoDetailPage />} />
              <Route path="finanzas" element={<FinanzasPage />} />
              <Route path="servicios" element={<ServiciosPage />} />
              <Route path="instalaciones" element={<InstalacionesPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
