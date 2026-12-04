import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export type TipoFacturacion =
  | 'CLASE_SUELTA'
  | 'CUOTA_MENSUAL'
  | 'BONO_CLASES'
  | 'PRECIO_PISTA';

export interface ServicioDto {
  id: number;
  uuid: string;
  nombre: string;
  descripcion: string | null;
  tipoFacturacion: TipoFacturacion;
  precio: number;
  numeroClasesIncluidas: number | null;
  diasCaducidad: number | null;
  activo: boolean;
}

export interface CrearServicioRequest {
  nombre: string;
  descripcion?: string | null;
  tipoFacturacion: TipoFacturacion;
  precio: number;
  numeroClasesIncluidas?: number | null;
  diasCaducidad?: number | null;
}

export const serviciosKeys = {
  all: ['servicios'] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getServicios(): Promise<ServicioDto[]> {
  const { data } = await apiClient.get<ServicioDto[]>('/servicios');
  return data;
}

export async function createServicio(payload: CrearServicioRequest): Promise<ServicioDto> {
  const { data } = await apiClient.post<ServicioDto>('/servicios', payload);
  return data;
}

export function useServicios() {
  return useQuery({
    queryKey: serviciosKeys.all,
    queryFn: getServicios,
  });
}

export function useCrearServicio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createServicio,
    onSuccess: (servicioCreado) => {
      void queryClient.invalidateQueries({ queryKey: serviciosKeys.all });
      toast.success(`Servicio "${servicioCreado.nombre}" creado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el servicio'));
    },
  });
}
