import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { isTokenExpired } from '@/api/auth.service';
import { useAuthStore } from '@/store/useAuthStore';

export function ProtectedRoute() {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const tokenExpirado = token ? isTokenExpired(token) : false;

  useEffect(() => {
    if (token && tokenExpirado) {
      logout();
    }
  }, [token, tokenExpirado, logout]);

  if (!token || tokenExpirado) {
    return <Navigate replace to="/login" />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
