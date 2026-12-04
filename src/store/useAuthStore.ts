import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AUTH_STORAGE_KEY, registrarHandlersAuth } from '@/api/axiosConfig';

export type RolUsuario = 'SUPERADMIN' | 'ENTRENADOR' | 'ALUMNO';

export interface AuthUser {
  usuarioId: number;
  email: string;
  rol: RolUsuario;
  entrenadorId: number | null;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: AUTH_STORAGE_KEY,
    }
  )
);

registrarHandlersAuth({
  obtenerToken: () => useAuthStore.getState().token,
  onUnauthorized: () => useAuthStore.getState().logout(),
});
