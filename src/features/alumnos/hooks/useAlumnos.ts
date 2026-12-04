import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';

export type ModalidadPago = 'POR_CLASE' | 'CUOTA_MENSUAL' | 'BONO';

export interface AlumnoDto {
  id: number;
  uuid: string;
  nombre: string;
  apellidos: string;
  apodo: string | null;
  dni: string | null;
  telefono: string | null;
  email: string | null;
  nivelJuego: string | null;
  modalidadPagoDefecto: ModalidadPago | null;
  saldoActual: number;
  clasesRecuperarDisponibles: number;
  pagadorHabitualNombre: string | null;
  responsablePagoId: number | null;
  createdAt?: string | null;
}

export interface CrearAlumnoRequest {
  nombre: string;
  apellidos: string;
  apodo?: string | null;
  dni?: string | null;
  telefono?: string | null;
  email?: string | null;
  nivelJuego?: string | null;
  modalidadPagoDefecto?: ModalidadPago | null;
  pagadorHabitualNombre?: string | null;
  responsablePagoId?: number | null;
}

export type ActualizarAlumnoRequest = CrearAlumnoRequest;

export interface ActualizarAlumnoVariables {
  uuid: string;
  data: ActualizarAlumnoRequest;
}

export const alumnosKeys = {
  all: ['alumnos'] as const,
  detalle: (uuid: string) => ['alumnos', 'detalle', uuid] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getAlumnos(): Promise<AlumnoDto[]> {
  const { data } = await apiClient.get<AlumnoDto[]>('/alumnos');
  return data;
}

export async function getAlumno(uuid: string): Promise<AlumnoDto> {
  const { data } = await apiClient.get<AlumnoDto>(`/alumnos/${uuid}`);
  return data;
}

export async function createAlumno(payload: CrearAlumnoRequest): Promise<AlumnoDto> {
  const { data } = await apiClient.post<AlumnoDto>('/alumnos', payload);
  return data;
}

export async function updateAlumno(
  uuid: string,
  payload: ActualizarAlumnoRequest
): Promise<AlumnoDto> {
  const { data } = await apiClient.put<AlumnoDto>(`/alumnos/${uuid}`, payload);
  return data;
}

export async function deleteAlumno(uuid: string): Promise<void> {
  await apiClient.delete(`/alumnos/${uuid}`);
}

export function useAlumnos() {
  return useQuery({
    queryKey: alumnosKeys.all,
    queryFn: getAlumnos,
  });
}

export function useAlumno(uuid?: string) {
  const queryClient = useQueryClient();
  const uuidLimpio = uuid?.trim() ?? '';

  return useQuery({
    queryKey: alumnosKeys.detalle(uuidLimpio),
    queryFn: () => getAlumno(uuidLimpio),
    enabled: uuidLimpio.length > 0,
    placeholderData: () =>
      queryClient
        .getQueryData<AlumnoDto[]>(alumnosKeys.all)
        ?.find((item) => item.uuid === uuidLimpio),
  });
}

export function useCrearAlumno() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAlumno,
    onSuccess: (alumnoCreado) => {
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(
        `Alumno "${alumnoCreado.nombre} ${alumnoCreado.apellidos}" creado correctamente`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el alumno'));
    },
  });
}

export function useActualizarAlumno() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ uuid, data }: ActualizarAlumnoVariables) => updateAlumno(uuid, data),
    onSuccess: (alumnoActualizado) => {
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(
        `Alumno "${alumnoActualizado.nombre} ${alumnoActualizado.apellidos}" actualizado correctamente`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo actualizar el alumno'));
    },
  });
}

export function useEliminarAlumno() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAlumno,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success('Alumno eliminado correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo eliminar el alumno'));
    },
  });
}
