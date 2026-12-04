import { jwtDecode, type JwtPayload } from 'jwt-decode';
import apiClient from '@/api/axiosConfig';
import type { AuthUser, RolUsuario } from '@/store/useAuthStore';

export interface AuthRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

interface PadelJwtPayload extends JwtPayload {
  sub?: string;
  usuarioId?: number;
  rol?: RolUsuario;
  entrenadorId?: number | null;
}

const ROLES_VALIDOS: ReadonlySet<RolUsuario> = new Set([
  'SUPERADMIN',
  'ENTRENADOR',
  'ALUMNO',
]);

export function decodeToken(token: string): AuthUser {
  const payload = jwtDecode<PadelJwtPayload>(token);

  if (
    typeof payload.usuarioId !== 'number' ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    !payload.rol ||
    !ROLES_VALIDOS.has(payload.rol)
  ) {
    throw new Error('El token JWT no contiene los claims obligatorios de usuario.');
  }

  return {
    usuarioId: payload.usuarioId,
    email: payload.sub,
    rol: payload.rol,
    entrenadorId: typeof payload.entrenadorId === 'number' ? payload.entrenadorId : null,
  };
}

export function isTokenExpired(token: string): boolean {
  try {
    const { exp } = jwtDecode<JwtPayload>(token);
    if (typeof exp !== 'number') {
      return true;
    }
    return exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export async function login(
  credentials: AuthRequest
): Promise<{ token: string; user: AuthUser }> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', credentials);
  const user = decodeToken(data.token);
  return { token: data.token, user };
}
