import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export type ModalidadCobro = 'POR_ALUMNO' | 'PISTA_DIVIDIDA';

export interface GrupoAlumnoFijoDto {
  id: number;
  uuid: string;
  alumnoId: number;
  alumnoNombre: string;
  posicionPista: number;
  precioPersonalizado: number | null;
  fechaInicio?: string | null;
}

export interface GrupoHorarioDto {
  id: number;
  uuid: string;
  nombreGrupo: string;
  pistaId: number;
  pistaNombre: string;
  clubId: number;
  clubNombre: string;
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  capacidad: number;
  modalidadCobro: ModalidadCobro;
  precioReferencia: number;
  fechaInicioVigencia: string;
  fechaFinVigencia: string | null;
  alumnosFijos: GrupoAlumnoFijoDto[];
}

export interface CrearGrupoHorarioRequest {
  pistaId: number;
  nombreGrupo: string;
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  capacidad: number;
  modalidadCobro: ModalidadCobro;
  precioReferencia: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
}

export type ActualizarGrupoHorarioRequest = CrearGrupoHorarioRequest;

export interface ActualizarGrupoVariables {
  grupoId: number;
  data: ActualizarGrupoHorarioRequest;
}

export interface AsignarAlumnoFijoRequest {
  alumnoId: number;
  posicionPista: number;
  precioPersonalizado?: number | null;
  fechaInicio?: string | null;
}

export interface ActualizarAlumnoFijoRequest {
  posicionPista: number;
  precioPersonalizado?: number | null;
  fechaInicio?: string | null;
}

export interface AsignarAlumnoVariables {
  grupoId: number;
  data: AsignarAlumnoFijoRequest;
}

export interface ActualizarAlumnoFijoVariables {
  grupoId: number;
  asignacionId: number;
  data: ActualizarAlumnoFijoRequest;
}

export interface EliminarAlumnoFijoVariables {
  grupoId: number;
  asignacionId: number;
}

export const gruposKeys = {
  all: ['grupos-horarios'] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getGrupos(): Promise<GrupoHorarioDto[]> {
  const { data } = await apiClient.get<GrupoHorarioDto[]>('/grupos-horarios');
  return data;
}

export async function createGrupo(payload: CrearGrupoHorarioRequest): Promise<GrupoHorarioDto> {
  const { data } = await apiClient.post<GrupoHorarioDto>('/grupos-horarios', payload);
  return data;
}

export async function updateGrupo(
  grupoId: number,
  payload: ActualizarGrupoHorarioRequest
): Promise<GrupoHorarioDto> {
  const { data } = await apiClient.put<GrupoHorarioDto>(`/grupos-horarios/${grupoId}`, payload);
  return data;
}

export async function deleteGrupo(grupoId: number): Promise<void> {
  await apiClient.delete(`/grupos-horarios/${grupoId}`);
}

export async function asignarAlumno(
  grupoId: number,
  payload: AsignarAlumnoFijoRequest
): Promise<GrupoAlumnoFijoDto> {
  const { data } = await apiClient.post<GrupoAlumnoFijoDto>(
    `/grupos-horarios/${grupoId}/alumnos-fijos`,
    payload
  );
  return data;
}

export async function updateAlumnoFijo(
  grupoId: number,
  asignacionId: number,
  payload: ActualizarAlumnoFijoRequest
): Promise<GrupoAlumnoFijoDto> {
  const { data } = await apiClient.put<GrupoAlumnoFijoDto>(
    `/grupos-horarios/${grupoId}/alumnos-fijos/${asignacionId}`,
    payload
  );
  return data;
}

export async function eliminarAlumnoFijo(
  grupoId: number,
  asignacionId: number
): Promise<void> {
  await apiClient.delete(`/grupos-horarios/${grupoId}/alumnos-fijos/${asignacionId}`);
}

export function useGrupos() {
  return useQuery({
    queryKey: gruposKeys.all,
    queryFn: getGrupos,
  });
}

export function useCrearGrupo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createGrupo,
    onSuccess: (grupoCreado) => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success(`Grupo "${grupoCreado.nombreGrupo}" creado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el grupo horario'));
    },
  });
}

export function useActualizarGrupo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ grupoId, data }: ActualizarGrupoVariables) => updateGrupo(grupoId, data),
    onSuccess: (grupoActualizado) => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success(`Grupo "${grupoActualizado.nombreGrupo}" actualizado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo actualizar el grupo horario'));
    },
  });
}

export function useEliminarGrupo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteGrupo,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success('Grupo horario eliminado correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo eliminar el grupo horario'));
    },
  });
}

export function useAsignarAlumno() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ grupoId, data }: AsignarAlumnoVariables) => asignarAlumno(grupoId, data),
    onSuccess: (asignacion) => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success(
        `Alumno asignado a la posición ${asignacion.posicionPista} correctamente`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo asignar el alumno al grupo'));
    },
  });
}

export function useActualizarAlumnoFijo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ grupoId, asignacionId, data }: ActualizarAlumnoFijoVariables) =>
      updateAlumnoFijo(grupoId, asignacionId, data),
    onSuccess: (asignacion) => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success(
        `${asignacion.alumnoNombre} actualizado en la posición ${asignacion.posicionPista}`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo actualizar el alumno en el grupo'));
    },
  });
}

export function useEliminarAlumnoFijo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ grupoId, asignacionId }: EliminarAlumnoFijoVariables) =>
      eliminarAlumnoFijo(grupoId, asignacionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: gruposKeys.all });
      toast.success('Alumno retirado del grupo correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo retirar al alumno del grupo'));
    },
  });
}
