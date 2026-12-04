import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export type SuperficiePista = 'MOQUETA_AZUL' | 'MOQUETA_VERDE' | 'HORMIGON';
export type TipoPared = 'CRISTAL' | 'MURO';

export interface ClubDto {
  id: number;
  uuid: string;
  nombre: string;
  direccion: string | null;
  colorHex: string | null;
}

export interface CrearClubRequest {
  nombre: string;
  direccion?: string | null;
  notas?: string | null;
  colorHex?: string | null;
}

export interface PistaDto {
  id: number;
  uuid: string;
  nombre: string;
  esCubierta: boolean;
  superficie: SuperficiePista;
  tipoPared: TipoPared;
  capacidadMaxima: number | null;
  clubId: number;
  clubNombre: string;
}

export interface CrearPistaRequest {
  clubId: number;
  nombre: string;
  esCubierta: boolean;
  superficie: SuperficiePista;
  tipoPared: TipoPared;
  capacidadMaxima?: number;
}

export const instalacionesKeys = {
  clubes: ['clubes'] as const,
  pistas: (clubId?: number) =>
    clubId !== undefined ? (['pistas', { clubId }] as const) : (['pistas'] as const),
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getClubes(): Promise<ClubDto[]> {
  const { data } = await apiClient.get<ClubDto[]>('/clubes');
  return data;
}

export async function createClub(payload: CrearClubRequest): Promise<ClubDto> {
  const { data } = await apiClient.post<ClubDto>('/clubes', payload);
  return data;
}

export async function getPistas(clubId?: number): Promise<PistaDto[]> {
  const { data } = await apiClient.get<PistaDto[]>('/pistas', {
    params: clubId !== undefined ? { clubId } : undefined,
  });
  return data;
}

export async function createPista(payload: CrearPistaRequest): Promise<PistaDto> {
  const { data } = await apiClient.post<PistaDto>('/pistas', payload);
  return data;
}

export function useClubes() {
  return useQuery({
    queryKey: instalacionesKeys.clubes,
    queryFn: getClubes,
  });
}

export function useCrearClub() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createClub,
    onSuccess: (clubCreado) => {
      void queryClient.invalidateQueries({ queryKey: instalacionesKeys.clubes });
      toast.success(`Club "${clubCreado.nombre}" creado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el club'));
    },
  });
}

export function usePistas(clubId?: number) {
  return useQuery({
    queryKey: instalacionesKeys.pistas(clubId),
    queryFn: () => getPistas(clubId),
  });
}

export function useCrearPista() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPista,
    onSuccess: (pistaCreada) => {
      void queryClient.invalidateQueries({ queryKey: ['pistas'] });
      toast.success(`Pista "${pistaCreada.nombre}" creada correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear la pista'));
    },
  });
}
