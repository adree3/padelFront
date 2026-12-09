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
  diasPorSemana: number | null;
  diasCaducidad: number | null;
  activo: boolean;
}

export interface CrearServicioRequest {
  nombre: string;
  descripcion?: string | null;
  tipoFacturacion: TipoFacturacion;
  precio: number;
  numeroClasesIncluidas?: number | null;
  diasPorSemana?: number | null;
  diasCaducidad?: number | null;
}

export interface ActualizarServicioRequest extends CrearServicioRequest {
  activo?: boolean;
}

export interface ActualizarServicioVariables {
  id: number;
  data: ActualizarServicioRequest;
}

export interface CambiarEstadoServicioVariables {
  id: number;
  activo: boolean;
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

export async function updateServicio(
  id: number,
  payload: ActualizarServicioRequest
): Promise<ServicioDto> {
  const { data } = await apiClient.put<ServicioDto>(`/servicios/${id}`, payload);
  return data;
}

export async function toggleEstadoServicio(id: number, activo: boolean): Promise<ServicioDto> {
  const { data } = await apiClient.patch<ServicioDto>(`/servicios/${id}/estado`, { activo });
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

export function useActualizarServicio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: ActualizarServicioVariables) => updateServicio(id, data),
    onSuccess: (servicioActualizado) => {
      void queryClient.invalidateQueries({ queryKey: serviciosKeys.all });
      toast.success(`Servicio "${servicioActualizado.nombre}" actualizado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo actualizar el servicio'));
    },
  });
}

export function useCambiarEstadoServicio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, activo }: CambiarEstadoServicioVariables) =>
      toggleEstadoServicio(id, activo),
    onSuccess: (servicioActualizado) => {
      void queryClient.invalidateQueries({ queryKey: serviciosKeys.all });
      toast.success(
        servicioActualizado.activo
          ? `Servicio "${servicioActualizado.nombre}" activado`
          : `Servicio "${servicioActualizado.nombre}" desactivado`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo cambiar el estado del servicio'));
    },
  });
}
