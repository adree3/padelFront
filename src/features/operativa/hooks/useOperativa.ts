import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';
import { sesionesKeys } from '@/features/calendario/hooks/useSesiones';

export type EstadoBolsaRecuperacion = 'PENDIENTE' | 'CONSUMIDA' | 'CADUCADA';

export interface BolsaRecuperacionDto {
  id: number;
  uuid: string;
  alumnoId: number;
  alumnoNombre: string;
  fechaCaducidad: string;
  estado: EstadoBolsaRecuperacion;
  fechaSesionOrigen: string;
}

export interface MarcarFaltaRequest {
  generaDerechoRecuperacion: boolean;
  conAviso: boolean;
}

export interface ConsumirRecuperacionRequest {
  bolsaRecuperacionId: number;
  sesionClaseDestinoId: number;
  posicionPista: number;
}

export interface MarcarFaltaVariables {
  asistenciaId: number;
  payload: MarcarFaltaRequest;
}

export const operativaKeys = {
  bolsas: ['bolsa-recuperaciones'] as const,
  bolsasPorAlumno: (alumnoId: number) => ['bolsa-recuperaciones', { alumnoId }] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function marcarFalta(
  asistenciaId: number,
  payload: MarcarFaltaRequest
): Promise<unknown> {
  const { data } = await apiClient.post(
    `/asistencias-operativa/${asistenciaId}/marcar-falta`,
    payload
  );
  return data;
}

export async function consumirRecuperacion(
  payload: ConsumirRecuperacionRequest
): Promise<unknown> {
  const { data } = await apiClient.post(
    '/asistencias-operativa/consumir-recuperacion',
    payload
  );
  return data;
}

export async function getBolsaRecuperaciones(alumnoId: number): Promise<BolsaRecuperacionDto[]> {
  const { data } = await apiClient.get<BolsaRecuperacionDto[]>('/bolsa-recuperaciones', {
    params: { alumnoId },
  });
  return data;
}

export function useBolsaRecuperaciones(alumnoId?: number | null) {
  const idValido = typeof alumnoId === 'number' && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: operativaKeys.bolsasPorAlumno(idValido),
    queryFn: () => getBolsaRecuperaciones(idValido),
    enabled: idValido > 0,
  });
}

export function useMarcarFalta() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ asistenciaId, payload }: MarcarFaltaVariables) =>
      marcarFalta(asistenciaId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: operativaKeys.bolsas });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(
        variables.payload.conAviso
          ? 'Falta con aviso registrada (derecho a recuperación generado)'
          : 'Falta sin aviso registrada'
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo registrar la falta'));
    },
  });
}

export function useConsumirRecuperacion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: consumirRecuperacion,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: operativaKeys.bolsas });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success('Recuperación asignada a la sesión correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo añadir la recuperación'));
    },
  });
}
