import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';
import { suscripcionesKeys } from '@/features/alumnos/hooks/useSuscripciones';
import {
  sesionesKeys,
  type AsistenciaSesionDto,
  type TipoLiquidacionSesion,
} from '@/features/calendario/hooks/useSesiones';

export type EstadoBolsaRecuperacion = 'PENDIENTE' | 'CONSUMIDA' | 'CADUCADA' | 'ANULADA';

export interface BolsaRecuperacionDto {
  id: number;
  uuid: string;
  alumnoId: number;
  alumnoNombre: string;
  fechaCaducidad: string | null;
  estado: EstadoBolsaRecuperacion;
  fechaSesionOrigen: string;
  fechaSesionConsumo?: string | null;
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

export interface ConsumirRecuperacionFifoRequest {
  alumnoId: number;
  sesionClaseDestinoId: number;
  posicionPista: number;
}

export interface MarcarFaltaVariables {
  asistenciaId: number;
  payload: MarcarFaltaRequest;
}

export interface ActualizarLiquidacionAsistenciaRequest {
  tipoLiquidacion: TipoLiquidacionSesion;
  importeDevengado?: number | null;
}

export interface ActualizarLiquidacionVariables {
  asistenciaId: number;
  payload: ActualizarLiquidacionAsistenciaRequest;
}

export const operativaKeys = {
  bolsas: ['bolsa-recuperaciones'] as const,
  bolsasPendientesGlobal: ['bolsa-recuperaciones', 'pendientes'] as const,
  bolsasPorAlumno: (alumnoId: number, incluirHistorial = false) =>
    ['bolsa-recuperaciones', { alumnoId, incluirHistorial }] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function marcarAsistio(asistenciaId: number): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.post<AsistenciaSesionDto>(
    `/asistencias-operativa/${asistenciaId}/asistio`
  );
  return data;
}

export async function marcarFalta(
  asistenciaId: number,
  payload: MarcarFaltaRequest
): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.post<AsistenciaSesionDto>(
    `/asistencias-operativa/${asistenciaId}/marcar-falta`,
    payload
  );
  return data;
}

export async function consumirRecuperacion(
  payload: ConsumirRecuperacionRequest
): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.post<AsistenciaSesionDto>(
    '/asistencias-operativa/consumir-recuperacion',
    payload
  );
  return data;
}

export async function consumirRecuperacionFifo(
  payload: ConsumirRecuperacionFifoRequest
): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.post<AsistenciaSesionDto>(
    '/asistencias-operativa/consumir-recuperacion-fifo',
    payload
  );
  return data;
}

export async function actualizarLiquidacionAsistencia(
  asistenciaId: number,
  payload: ActualizarLiquidacionAsistenciaRequest
): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.patch<AsistenciaSesionDto>(
    `/asistencias-operativa/${asistenciaId}/liquidacion`,
    payload
  );
  return data;
}

export async function getBolsaRecuperaciones(
  alumnoId: number,
  incluirHistorial = false
): Promise<BolsaRecuperacionDto[]> {
  const { data } = await apiClient.get<BolsaRecuperacionDto[]>('/bolsa-recuperaciones', {
    params: { alumnoId, ...(incluirHistorial ? { incluirHistorial: true } : {}) },
  });
  return data;
}

export async function getBolsasPendientesGlobal(): Promise<BolsaRecuperacionDto[]> {
  const { data } = await apiClient.get<BolsaRecuperacionDto[]>(
    '/bolsa-recuperaciones/pendientes'
  );
  return data;
}

export function useBolsaRecuperaciones(
  alumnoId?: number | null,
  incluirHistorial = false
) {
  const idValido = typeof alumnoId === 'number' && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: operativaKeys.bolsasPorAlumno(idValido, incluirHistorial),
    queryFn: () => getBolsaRecuperaciones(idValido, incluirHistorial),
    enabled: idValido > 0,
  });
}

export function useBolsasPendientesGlobal(enabled = true) {
  return useQuery({
    queryKey: operativaKeys.bolsasPendientesGlobal,
    queryFn: getBolsasPendientesGlobal,
    enabled,
  });
}

export function useMarcarAsistio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: marcarAsistio,
    onSuccess: (asistencia) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      toast.success(`Asistencia confirmada para ${asistencia.alumnoNombre}`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo confirmar la asistencia'));
    },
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
      void queryClient.invalidateQueries({ queryKey: suscripcionesKeys.all });
      const tipo = variables.payload.conAviso ? 'Falta con aviso' : 'Falta sin aviso';
      const detalle = variables.payload.generaDerechoRecuperacion
        ? ' (sin penalización / con derecho)'
        : ' (penalizada)';
      toast.success(`${tipo} registrada${detalle}`);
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

export function useConsumirRecuperacionFifo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: consumirRecuperacionFifo,
    onSuccess: (asistencia) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: operativaKeys.bolsas });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(
        `${asistencia.alumnoNombre} asignado en posición ${asistencia.posicionPista} (recuperación FIFO)`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo asignar la recuperación FIFO'));
    },
  });
}

export function useActualizarLiquidacionAsistencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ asistenciaId, payload }: ActualizarLiquidacionVariables) =>
      actualizarLiquidacionAsistencia(asistenciaId, payload),
    onSuccess: (asistencia) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: suscripcionesKeys.all });
      const etiqueta =
        asistencia.tipoLiquidacion === 'INVITACION'
          ? 'Invitación (0 €)'
          : asistencia.tipoLiquidacion === 'BONO'
            ? 'Bono'
            : asistencia.tipoLiquidacion === 'CUOTA_MENSUAL'
              ? 'Cuota mensual'
              : 'Clase suelta';
      toast.success(`${asistencia.alumnoNombre}: liquidación cambiada a ${etiqueta}`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo actualizar la liquidación de la plaza'));
    },
  });
}
