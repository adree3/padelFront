import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export interface AjustesEntrenadorDto {
  horasAntelacionFalta: number;
  diasCaducidadBolsa: number;
}

export interface ActualizarAjustesEntrenadorRequest {
  horasAntelacionFalta?: number;
  diasCaducidadBolsa?: number;
}

export const ajustesEntrenadorKeys = {
  all: ['entrenador', 'ajustes'] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getAjustesEntrenador(): Promise<AjustesEntrenadorDto> {
  const { data } = await apiClient.get<AjustesEntrenadorDto>('/entrenador/ajustes');
  return data;
}

export async function patchAjustesEntrenador(
  payload: ActualizarAjustesEntrenadorRequest
): Promise<AjustesEntrenadorDto> {
  const { data } = await apiClient.patch<AjustesEntrenadorDto>('/entrenador/ajustes', payload);
  return data;
}

export function useAjustesEntrenador(enabled = true) {
  return useQuery({
    queryKey: ajustesEntrenadorKeys.all,
    queryFn: getAjustesEntrenador,
    enabled,
  });
}

export function useActualizarAjustesEntrenador() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchAjustesEntrenador,
    onSuccess: (ajustes) => {
      queryClient.setQueryData(ajustesEntrenadorKeys.all, ajustes);
      toast.success('Ajustes operativos actualizados');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudieron actualizar los ajustes'));
    },
  });
}
