import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';
import { suscripcionesKeys } from '@/features/alumnos/hooks/useSuscripciones';
import { finanzasKeys } from '@/features/finanzas/hooks/useFinanzas';

export type RolEnSesion = 'TITULAR' | 'RECUPERACION' | 'INVITADO';

export type TipoLiquidacionSesion =
  | 'CUOTA_MENSUAL'
  | 'BONO'
  | 'CLASE_SUELTA'
  | 'RECUPERACION'
  | 'INVITACION';

export type EstadoAsistencia =
  | 'CONFIRMADO'
  | 'ASISTIO'
  | 'FALTA_CON_AVISO'
  | 'FALTA_SIN_AVISO';

export type EstadoSesion =
  | 'PROGRAMADA'
  | 'IMPARTIDA'
  | 'CANCELADA_LLUVIA'
  | 'CANCELADA_PROFE'
  | 'FESTIVO';

export interface AsistenciaSesionDto {
  id: number;
  uuid: string;
  alumnoId: number;
  alumnoNombre: string;
  posicionPista: number;
  rolEnSesion: RolEnSesion;
  tipoLiquidacion?: TipoLiquidacionSesion | null;
  estadoAsistencia: EstadoAsistencia;
  fechaAvisoFalta: string | null;
  importeDevengado: number;
  generaDerechoRecuperacion: boolean;
  suscripcionBonoId?: number | null;
}

export interface SesionClaseDto {
  id: number;
  uuid: string;
  grupoHorarioId: number | null;
  grupoHorarioNombre: string | null;
  pistaId: number;
  pistaNombre: string;
  clubId: number;
  clubNombre: string;
  titulo: string | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  capacidad: number;
  estado: EstadoSesion;
  notas: string | null;
  asistencias: AsistenciaSesionDto[];
}

export interface CrearSesionClaseRequest {
  pistaId: number;
  titulo?: string | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  capacidad?: number;
  notas?: string | null;
}

export interface GenerarSesionesRequest {
  grupoHorarioId: number;
  fechaInicio: string;
  fechaFin: string;
}

export interface GenerarSesionesMasivoRequest {
  fechaInicio: string;
  fechaFin: string;
}

export interface AnadirAsistenciaInvitadoRequest {
  alumnoId: number;
  posicionPista: number;
  importeDevengado?: number | null;
  tipoLiquidacion?: TipoLiquidacionSesion | null;
}

export interface FinalizarSesionResponse {
  sesion: SesionClaseDto;
  asistenciasLiquidadas: number;
  bonosConsumidos: number;
  cargosGenerados: number;
  importeTotalCargado: number;
  avisos: string[];
}

export interface AnadirAsistenciaInvitadoVariables {
  sesionId: number;
  data: AnadirAsistenciaInvitadoRequest;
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

export async function crearSesionManual(
  payload: CrearSesionClaseRequest
): Promise<SesionClaseDto> {
  const { data } = await apiClient.post<SesionClaseDto>('/sesiones-clase', payload);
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

export async function generarSesionesMasivo(
  payload: GenerarSesionesMasivoRequest
): Promise<SesionClaseDto[]> {
  const { data } = await apiClient.post<SesionClaseDto[]>(
    '/sesiones-clase/generar-masivo',
    payload
  );
  return data;
}

export async function anadirAsistenciaInvitado(
  sesionId: number,
  payload: AnadirAsistenciaInvitadoRequest
): Promise<AsistenciaSesionDto> {
  const { data } = await apiClient.post<AsistenciaSesionDto>(
    `/sesiones-clase/${sesionId}/asistencias`,
    payload
  );
  return data;
}

export async function finalizarSesion(sesionId: number): Promise<FinalizarSesionResponse> {
  const { data } = await apiClient.post<FinalizarSesionResponse>(
    `/sesiones-clase/${sesionId}/finalizar`
  );
  return data;
}

export function useSesiones(inicio: string, fin: string) {
  return useQuery({
    queryKey: sesionesKeys.rango(inicio, fin),
    queryFn: () => getSesiones(inicio, fin),
    enabled: Boolean(inicio && fin),
    placeholderData: (previousData) => previousData,
  });
}

export function useCrearSesionManual() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: crearSesionManual,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      toast.success('Clase suelta creada correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear la clase suelta'));
    },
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
          : 'No había nuevas sesiones pendientes por generar en ese rango'
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudieron generar las sesiones desde la agenda'));
    },
  });
}

export function useGenerarSesionesMasivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generarSesionesMasivo,
    onSuccess: (sesionesGeneradas) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      const total = Array.isArray(sesionesGeneradas) ? sesionesGeneradas.length : 0;
      toast.success(
        total > 0
          ? `Generación masiva completada: ${total} ${total === 1 ? 'sesión creada' : 'sesiones creadas'}`
          : 'No había sesiones nuevas pendientes de generar en ese rango'
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo completar la generación masiva'));
    },
  });
}

export function useAnadirAsistenciaInvitado() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sesionId, data }: AnadirAsistenciaInvitadoVariables) =>
      anadirAsistenciaInvitado(sesionId, data),
    onSuccess: (asistencia) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: suscripcionesKeys.all });
      toast.success(
        `${asistencia.alumnoNombre} añadido en la posición ${asistencia.posicionPista}`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo añadir el invitado a la sesión'));
    },
  });
}

export function useFinalizarSesion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: finalizarSesion,
    onSuccess: (resumen) => {
      void queryClient.invalidateQueries({ queryKey: sesionesKeys.all });
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      void queryClient.invalidateQueries({ queryKey: suscripcionesKeys.all });

      const partes: string[] = [];
      if (resumen.bonosConsumidos > 0) {
        partes.push(
          `${resumen.bonosConsumidos} ${resumen.bonosConsumidos === 1 ? 'bono descontado' : 'bonos descontados'}`
        );
      }
      if (resumen.cargosGenerados > 0) {
        const importe = Number(resumen.importeTotalCargado ?? 0).toFixed(2);
        partes.push(
          `${resumen.cargosGenerados} ${resumen.cargosGenerados === 1 ? 'cargo' : 'cargos'} (${importe} €)`
        );
      }

      const mensajePrincipal =
        partes.length > 0
          ? `Clase finalizada · ${partes.join(' · ')}`
          : `Clase finalizada (${resumen.asistenciasLiquidadas} ${resumen.asistenciasLiquidadas === 1 ? 'asistencia liquidada' : 'asistencias liquidadas'})`;

      toast.success(mensajePrincipal);

      if (resumen.avisos && resumen.avisos.length > 0) {
        toast.warning(`Avisos al cierre: ${resumen.avisos.join(' · ')}`, {
          duration: 7000,
        });
      }
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo finalizar la sesión de clase'));
    },
  });
}
