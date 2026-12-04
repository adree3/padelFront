/// <reference types="vite/client" />
import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

export const AUTH_STORAGE_KEY = 'padelsoft-auth';
export const TOKEN_STORAGE_KEY = 'padelsoft_token';
export const TENANT_STORAGE_KEY = 'padelsoft_tenant_id';

export interface ProblemaDetalle {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  timestamp?: string;
  errores?: Record<string, string>;
}

interface AuthInterceptorHandlers {
  obtenerToken?: () => string | null;
  obtenerTenantId?: () => string | null;
  onUnauthorized?: () => void;
}

let authHandlers: AuthInterceptorHandlers = {};

/**
 * Permite enlazar el store global de Zustand (ej. useAuthStore) con los
 * interceptores de Axios sin introducir dependencias circulares.
 */
export function registrarHandlersAuth(handlers: AuthInterceptorHandlers): void {
  authHandlers = handlers;
}

function leerDesdeZustandPersistido(): { token?: string | null; tenantId?: string | null } {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {
      state?: { token?: string | null; tenantId?: string | null; tenantIdSuplantado?: string | null };
    };
    return {
      token: parsed.state?.token ?? null,
      tenantId: parsed.state?.tenantIdSuplantado ?? parsed.state?.tenantId ?? null,
    };
  } catch {
    return {};
  }
}

function obtenerTokenActual(): string | null {
  if (authHandlers.obtenerToken) {
    return authHandlers.obtenerToken();
  }
  const persistido = leerDesdeZustandPersistido();
  return persistido.token ?? localStorage.getItem(TOKEN_STORAGE_KEY);
}

function obtenerTenantIdActual(): string | null {
  if (authHandlers.obtenerTenantId) {
    return authHandlers.obtenerTenantId();
  }
  const persistido = leerDesdeZustandPersistido();
  return persistido.tenantId ?? localStorage.getItem(TENANT_STORAGE_KEY);
}

function limpiarSesionLocal(): void {
  if (authHandlers.onUnauthorized) {
    authHandlers.onUnauthorized();
  }
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(TENANT_STORAGE_KEY);
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = obtenerTokenActual();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const tenantId = obtenerTenantIdActual();
    if (tenantId) {
      config.headers['X-Tenant-Id'] = tenantId;
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ProblemaDetalle>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const esPeticionLogin = requestUrl.includes('/auth/login');

    if (status === 401 && !esPeticionLogin) {
      limpiarSesionLocal();

      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
