import { useQuery } from '@tanstack/react-query';
import apiClient from '@/api/axiosConfig';

export type TipoSuscripcion = 'MENSUALIDAD' | 'BONO';

export type EstadoSuscripcion = 'ACTIVO' | 'AGOTADO' | 'PAUSADO' | 'CANCELADO';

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
  fechaInicio: string;
  fechaFinCaducidad: string | null;
  estado: EstadoSuscripcion;
}

export const suscripcionesKeys = {
  all: ['suscripciones-bonos'] as const,
  porAlumno: (alumnoId: number) => ['suscripciones-bonos', { alumnoId }] as const,
};

export async function getSuscripciones(alumnoId: number): Promise<SuscripcionBonoDto[]> {
  const { data } = await apiClient.get<SuscripcionBonoDto[]>('/suscripciones-bonos', {
    params: { alumnoId },
  });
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
