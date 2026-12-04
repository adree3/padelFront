import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export type RolEnSesion = 'TITULAR' | 'RECUPERACION';

export type EstadoAsistencia = 'CONFIRMADO' | 'FALTA_CON_AVISO' | 'FALTA_SIN_AVISO';

export type EstadoSesion = 'PROGRAMADA' | 'IMPARTIDA' | 'CANCELADA';

export interface AsistenciaSesionDto {
  id: number;
  uuid: string;
  alumnoId: number;
  alumnoNombre: string;
  posicionPista: number;
  rolEnSesion: RolEnSesion;
  estadoAsistencia: EstadoAsistencia;
}

export interface SesionClaseDto {
  id: number;
  uuid: string;
  grupoHorarioId: number | null;
  grupoHorarioNombre: string | null;
  pistaId: number;
  pistaNombre: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: EstadoSesion;
  asistencias: AsistenciaSesionDto[];
}

export interface GenerarSesionesRequest {
  grupoHorarioId: number;
  fechaInicio: string;
  fechaFin: string;
}

export const sesionesKeys = {
  all: ['sesiones-clase'] as const,
  rango: (inicio: string, fin: string) => ['sesiones-clase', { inicio, fin }] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getSesiones(inicio: string, fin: string): Promise<SesionClaseDto[]> {
  const { data } = await apiClient.get<SesionClaseDto[]>('/sesiones-clase', {
    params: { inicio, fin },
  });
  return data;
}

export async function generarDesdeGrupo(
  payload: GenerarSesionesRequest
): Promise<SesionClaseDto[]> {
  const { data } = await apiClient.post<SesionClaseDto[]>(
    '/sesiones-clase/generar-desde-grupo',
    payload
  );
  return data;
}

export function useSesiones(inicio: string, fin: string) {
  return useQuery({
    queryKey: sesionesKeys.rango(inicio, fin),
    queryFn: () => getSesiones(inicio, fin),
    enabled: Boolean(inicio && fin),
  });
}

export function useGenerarSesiones() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generarDesdeGrupo,
    onSuccess: (sesionesGeneradas) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      const total = Array.isArray(sesionesGeneradas) ? sesionesGeneradas.length : 0;
      toast.success(
        total > 0
          ? `Se generaron ${total} ${total === 1 ? 'sesión' : 'sesiones'} correctamente`
          : 'Sesiones generadas correctamente'
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudieron generar las sesiones desde la agenda'));
    },
  });
}
