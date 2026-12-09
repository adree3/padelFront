import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';
import { finanzasKeys } from '@/features/finanzas/hooks/useFinanzas';

export type TipoSuscripcion = 'MENSUALIDAD' | 'BONO';

export type EstadoSuscripcion = 'ACTIVO' | 'AGOTADO' | 'CADUCADO' | 'PAUSADO' | 'CANCELADO';

export interface SuscripcionBonoDto {
  id: number;
  uuid?: string;
  alumnoId: number;
  alumnoNombre: string;
  servicioId: number;
  servicioNombre: string;
  tipo: TipoSuscripcion;
  precioAcordado: number;
  clasesTotalesBono: number | null;
  clasesRestantesBono: number | null;
  creditosDisponiblesReales: number | null;
  fechaInicio: string;
  fechaFinCaducidad: string | null;
  estado: EstadoSuscripcion;
  cargoGeneradoId: number | null;
}

export interface SaldoBonosAlumnoDto {
  alumnoId: number;
  clasesRestantesTotales: number;
  reservasFuturasConBono: number;
  creditosDisponiblesReales: number;
  bonosActivosCount: number;
}

export interface CrearSuscripcionBonoRequest {
  alumnoId: number;
  servicioId: number;
  fechaInicio: string;
  precioAcordado: number;
  generarCargo?: boolean;
}

export const suscripcionesKeys = {
  all: ['suscripciones-bonos'] as const,
  porAlumno: (alumnoId: number) => ['suscripciones-bonos', { alumnoId }] as const,
  saldoPorAlumno: (alumnoId: number) => ['suscripciones-bonos', 'saldo', { alumnoId }] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getSuscripciones(alumnoId: number): Promise<SuscripcionBonoDto[]> {
  const { data } = await apiClient.get<SuscripcionBonoDto[]>('/suscripciones-bonos', {
    params: { alumnoId },
  });
  return data;
}

export async function getSaldoBonosAlumno(alumnoId: number): Promise<SaldoBonosAlumnoDto> {
  const { data } = await apiClient.get<SaldoBonosAlumnoDto>('/suscripciones-bonos/saldo', {
    params: { alumnoId },
  });
  return data;
}

export async function createSuscripcion(
  payload: CrearSuscripcionBonoRequest
): Promise<SuscripcionBonoDto> {
  const { data } = await apiClient.post<SuscripcionBonoDto>('/suscripciones-bonos', payload);
  return data;
}

export function useSuscripciones(alumnoId?: number | null) {
  const idValido =
    typeof alumnoId === 'number' && Number.isInteger(alumnoId) && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: suscripcionesKeys.porAlumno(idValido),
    queryFn: () => getSuscripciones(idValido),
    enabled: idValido > 0,
  });
}

export function useSaldoBonosAlumno(alumnoId?: number | null) {
  const idValido =
    typeof alumnoId === 'number' && Number.isInteger(alumnoId) && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: suscripcionesKeys.saldoPorAlumno(idValido),
    queryFn: () => getSaldoBonosAlumno(idValido),
    enabled: idValido > 0,
    refetchOnMount: 'always',
  });
}

export function useCrearSuscripcion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSuscripcion,
    onSuccess: (creada) => {
      void queryClient.invalidateQueries({ queryKey: suscripcionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(
        creada.cargoGeneradoId
          ? `"${creada.servicioNombre}" asignado y cargo emitido en Finanzas`
          : `"${creada.servicioNombre}" asignado correctamente`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo asignar la suscripción o bono'));
    },
  });
}
