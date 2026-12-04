import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';

export type OrigenCargo = 'MANUAL' | 'MENSUALIDAD' | 'BONO';

export type EstadoPagoCargo = 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'ANULADO';

export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'BIZUM' | 'TARJETA';

export type EstadoPago = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';

export interface CargoAlumnoDto {
  id: number;
  alumnoId: number;
  alumnoNombre: string;
  origenTipo: OrigenCargo;
  asistenciaSesionId?: number | null;
  suscripcionBonoId?: number | null;
  concepto: string;
  importeTotal: number;
  importePagado: number;
  importePendiente: number;
  estadoPago: EstadoPagoCargo;
  fechaEmision: string;
}

export interface PagoDto {
  id: number;
  alumnoId: number | null;
  alumnoNombre: string | null;
  metodoPago: MetodoPago;
  importe: number;
  fechaPago: string;
  estado: EstadoPago;
  nombreOrdenanteBanco: string | null;
  referenciaExternaBanco: string | null;
}

export interface CrearCargoManualRequest {
  alumnoId: number;
  origenTipo: OrigenCargo;
  concepto: string;
  importeTotal: number;
}

export interface RegistrarPagoRequest {
  metodoPago: MetodoPago;
  importe: number;
  fechaPago: string;
  nombreOrdenanteBanco?: string | null;
  alumnoId?: number | null;
  referenciaExternaBanco?: string | null;
}

export interface ConciliarPagoRequest {
  pagoId: number;
  cargoAlumnoId: number;
  importeAplicado: number;
}

export const finanzasKeys = {
  all: ['finanzas'] as const,
  cargosPendientes: ['finanzas', 'cargos-pendientes'] as const,
  cargosPendientesPorAlumno: (alumnoId: number) =>
    ['finanzas', 'cargos-pendientes', { alumnoId }] as const,
  pagosPendientes: ['finanzas', 'pagos-pendientes'] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getCargosPendientes(alumnoId: number): Promise<CargoAlumnoDto[]> {
  const { data } = await apiClient.get<CargoAlumnoDto[]>('/finanzas/cargos/pendientes', {
    params: { alumnoId },
  });
  return data;
}

export async function createCargo(payload: CrearCargoManualRequest): Promise<CargoAlumnoDto> {
  const { data } = await apiClient.post<CargoAlumnoDto>('/finanzas/cargos', payload);
  return data;
}

export async function getPagosPendientes(): Promise<PagoDto[]> {
  const { data } = await apiClient.get<PagoDto[]>('/finanzas/pagos/pendientes');
  return data;
}

export async function registrarPago(payload: RegistrarPagoRequest): Promise<PagoDto> {
  const { data } = await apiClient.post<PagoDto>('/finanzas/pagos', payload);
  return data;
}

export async function conciliarPago(payload: ConciliarPagoRequest): Promise<unknown> {
  const { data } = await apiClient.post('/finanzas/conciliaciones', payload);
  return data;
}

export function useCargosPendientes(alumnoId?: number | null) {
  const idValido = typeof alumnoId === 'number' && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: finanzasKeys.cargosPendientesPorAlumno(idValido),
    queryFn: () => getCargosPendientes(idValido),
    enabled: idValido > 0,
  });
}

export function usePagosPendientes() {
  return useQuery({
    queryKey: finanzasKeys.pagosPendientes,
    queryFn: getPagosPendientes,
  });
}

export function useCrearCargo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCargo,
    onSuccess: (cargoCreado) => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.cargosPendientes });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(`Cargo "${cargoCreado.concepto}" creado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el cargo'));
    },
  });
}

export function useRegistrarPago() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registrarPago,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.pagosPendientes });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success('Pago registrado correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo registrar el pago'));
    },
  });
}

export function useConciliarPago() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: conciliarPago,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.pagosPendientes });
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.cargosPendientes });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success('Conciliación aplicada correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo conciliar el pago con el cargo'));
    },
  });
}
