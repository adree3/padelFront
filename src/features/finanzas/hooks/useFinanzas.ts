import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { type ProblemaDetalle } from '@/api/axiosConfig';
import { alumnosKeys } from '@/features/alumnos/hooks/useAlumnos';

export type OrigenCargo = 'CLASE_SUELTA' | 'CUOTA_MENSUAL' | 'BONO' | 'AJUSTE';

export type EstadoPagoCargo = 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'ANULADO';

export type MetodoPago = 'BIZUM' | 'EFECTIVO' | 'TRANSFERENCIA';

export type EstadoPago = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';

export interface CargoAlumnoDto {
  id: number;
  uuid?: string;
  alumnoId: number;
  alumnoNombre: string;
  alumnoOrigenId?: number | null;
  origenTipo: OrigenCargo;
  asistenciaSesionId?: number | null;
  suscripcionBonoId?: number | null;
  concepto: string;
  importeTotal: number;
  importePagado: number;
  importePendiente: number;
  estadoPago: EstadoPagoCargo;
  fechaEmision: string;
  periodoMes?: string | null;
}

export interface PagoDto {
  id: number;
  uuid?: string;
  alumnoId: number | null;
  alumnoNombre: string | null;
  metodoPago: MetodoPago;
  importe: number;
  importeConciliado: number;
  importeDisponible: number;
  fechaPago: string;
  estado: EstadoPago;
  nombreOrdenanteBanco: string | null;
  referenciaExternaBanco: string | null;
}

export interface ConciliacionPagoDto {
  id: number;
  pagoId: number;
  cargoAlumnoId: number;
  importeAplicado: number;
  createdAt: string;
}

export interface ResumenFinanzasDto {
  mes: string;
  cobradoMesTotal: number;
  cobradoBizum: number;
  cobradoEfectivo: number;
  cobradoTransferencia: number;
  pendienteCobroTotal: number;
  alumnosConDeudaCount: number;
  porConciliarTotal: number;
  morosidadMas30DiasImporte: number;
  morosidadMas30DiasCount: number;
}

export interface FiltrosCargos {
  estado?: EstadoPagoCargo | null;
  origen?: OrigenCargo | null;
  alumnoId?: number | null;
}

export interface FiltrosPagos {
  desde?: string | null;
  hasta?: string | null;
  estado?: EstadoPago | null;
  metodoPago?: MetodoPago | null;
  alumnoId?: number | null;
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

export interface CobroRapidoRequest {
  alumnoId: number;
  importe: number;
  metodoPago: MetodoPago;
  fechaPago?: string | null;
  nombreOrdenanteBanco?: string | null;
  referenciaExternaBanco?: string | null;
  cargoIds?: number[] | null;
}

export interface CobroRapidoResponse {
  pago: PagoDto;
  conciliaciones: ConciliacionPagoDto[];
  importeAplicadoTotal: number;
  importeSobrante: number;
}

export type ModoCalculoFacturacionMes = 'SESIONES_REALES' | 'TARIFA_PLANA_4_SEM';

export interface FacturarMesPreviewItemDto {
  alumnoId: number;
  alumnoNombre: string;
  pagadorId: number | null;
  pagadorNombre: string | null;
  origenCalculo: 'SUSCRIPCION_MENSUAL' | 'GRUPOS_FIJOS';
  sesionesEstimadas: number;
  importeSugerido: number;
  conceptoSugerido: string;
  detalleGrupos: string;
  prorrateado: boolean;
  yaFacturado: boolean;
}

export interface FacturarMesPreviewResponse {
  mes: string;
  modoCalculo: ModoCalculoFacturacionMes;
  totalAlumnos: number;
  pendientesCount: number;
  yaFacturadosCount: number;
  importeTotalPendiente: number;
  items: FacturarMesPreviewItemDto[];
}

export interface FacturarMesItemRequest {
  alumnoId: number;
  importeFinal: number;
  concepto: string;
}

export interface FacturarMesRequest {
  mes: string;
  items: FacturarMesItemRequest[];
}

export interface FacturarMesResponse {
  mes: string;
  cargosEmitidos: number;
  omitidosYaFacturados: number;
  importeTotalEmitido: number;
}

export const finanzasKeys = {
  all: ['finanzas'] as const,
  cargos: (filtros?: FiltrosCargos) => ['finanzas', 'cargos', filtros ?? {}] as const,
  cargosPendientes: ['finanzas', 'cargos-pendientes'] as const,
  cargosPendientesPorAlumno: (alumnoId: number) =>
    ['finanzas', 'cargos-pendientes', { alumnoId }] as const,
  pagos: (filtros?: FiltrosPagos) => ['finanzas', 'pagos', filtros ?? {}] as const,
  pagosPendientes: ['finanzas', 'pagos-pendientes'] as const,
  resumen: (mes?: string) => ['finanzas', 'resumen', { mes: mes ?? 'actual' }] as const,
  previewFacturarMes: (mes: string, modoCalculo: ModoCalculoFacturacionMes) =>
    ['finanzas', 'facturar-mes-preview', { mes, modoCalculo }] as const,
};

function extraerMensajeError(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ProblemaDetalle>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? fallback;
  }
  return fallback;
}

export async function getCargos(filtros?: FiltrosCargos): Promise<CargoAlumnoDto[]> {
  const params: Record<string, string | number> = {};
  if (filtros?.estado) params.estado = filtros.estado;
  if (filtros?.origen) params.origen = filtros.origen;
  if (filtros?.alumnoId && filtros.alumnoId > 0) params.alumnoId = filtros.alumnoId;

  const { data } = await apiClient.get<CargoAlumnoDto[]>('/finanzas/cargos', { params });
  return data;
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

export async function anularCargo(cargoId: number): Promise<CargoAlumnoDto> {
  const { data } = await apiClient.patch<CargoAlumnoDto>(`/finanzas/cargos/${cargoId}/anular`);
  return data;
}

export async function getPagos(filtros?: FiltrosPagos): Promise<PagoDto[]> {
  const params: Record<string, string | number> = {};
  if (filtros?.desde) params.desde = filtros.desde;
  if (filtros?.hasta) params.hasta = filtros.hasta;
  if (filtros?.estado) params.estado = filtros.estado;
  if (filtros?.metodoPago) params.metodoPago = filtros.metodoPago;
  if (filtros?.alumnoId && filtros.alumnoId > 0) params.alumnoId = filtros.alumnoId;

  const { data } = await apiClient.get<PagoDto[]>('/finanzas/pagos', { params });
  return data;
}

export async function getPagosPendientes(): Promise<PagoDto[]> {
  const { data } = await apiClient.get<PagoDto[]>('/finanzas/pagos/pendientes');
  return data;
}

export async function getResumenFinanzas(mes?: string): Promise<ResumenFinanzasDto> {
  const params = mes ? { mes } : undefined;
  const { data } = await apiClient.get<ResumenFinanzasDto>('/finanzas/resumen', { params });
  return data;
}

export async function registrarPago(payload: RegistrarPagoRequest): Promise<PagoDto> {
  const { data } = await apiClient.post<PagoDto>('/finanzas/pagos', payload);
  return data;
}

export async function conciliarPago(payload: ConciliarPagoRequest): Promise<ConciliacionPagoDto> {
  const { data } = await apiClient.post<ConciliacionPagoDto>('/finanzas/conciliaciones', payload);
  return data;
}

export async function ejecutarCobroRapido(
  payload: CobroRapidoRequest
): Promise<CobroRapidoResponse> {
  const { data } = await apiClient.post<CobroRapidoResponse>('/finanzas/cobro-rapido', payload);
  return data;
}

export async function getPreviewFacturarMes(
  mes: string,
  modoCalculo: ModoCalculoFacturacionMes
): Promise<FacturarMesPreviewResponse> {
  const { data } = await apiClient.get<FacturarMesPreviewResponse>(
    '/finanzas/facturar-mes/preview',
    { params: { mes, modoCalculo } }
  );
  return data;
}

export async function ejecutarFacturarMes(
  payload: FacturarMesRequest
): Promise<FacturarMesResponse> {
  const { data } = await apiClient.post<FacturarMesResponse>('/finanzas/facturar-mes', payload);
  return data;
}

export function useCargos(filtros?: FiltrosCargos, enabled = true) {
  return useQuery({
    queryKey: finanzasKeys.cargos(filtros),
    queryFn: () => getCargos(filtros),
    enabled,
  });
}

export function useCargosPendientes(alumnoId?: number | null) {
  const idValido = typeof alumnoId === 'number' && alumnoId > 0 ? alumnoId : 0;

  return useQuery({
    queryKey: finanzasKeys.cargosPendientesPorAlumno(idValido),
    queryFn: () => getCargosPendientes(idValido),
    enabled: idValido > 0,
  });
}

export function usePagos(filtros?: FiltrosPagos, enabled = true) {
  return useQuery({
    queryKey: finanzasKeys.pagos(filtros),
    queryFn: () => getPagos(filtros),
    enabled,
  });
}

export function usePagosPendientes() {
  return useQuery({
    queryKey: finanzasKeys.pagosPendientes,
    queryFn: getPagosPendientes,
  });
}

export function useResumenFinanzas(mes?: string) {
  return useQuery({
    queryKey: finanzasKeys.resumen(mes),
    queryFn: () => getResumenFinanzas(mes),
    placeholderData: (previousData) => previousData,
  });
}

export function usePreviewFacturarMes(
  mes: string,
  modoCalculo: ModoCalculoFacturacionMes,
  enabled = true
) {
  return useQuery({
    queryKey: finanzasKeys.previewFacturarMes(mes, modoCalculo),
    queryFn: () => getPreviewFacturarMes(mes, modoCalculo),
    enabled: enabled && Boolean(mes),
  });
}

export function useCrearCargo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCargo,
    onSuccess: (cargoCreado) => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(`Cargo "${cargoCreado.concepto}" creado correctamente`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo crear el cargo'));
    },
  });
}

export function useAnularCargo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: anularCargo,
    onSuccess: (cargoAnulado) => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success(`Cargo "${cargoAnulado.concepto}" anulado y saldo revertido`);
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo anular el cargo'));
    },
  });
}

export function useRegistrarPago() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registrarPago,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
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
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      toast.success('Conciliación aplicada correctamente');
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo conciliar el pago con el cargo'));
    },
  });
}

export function useCobroRapido() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ejecutarCobroRapido,
    onSuccess: (respuesta) => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });

      const sobrante = Number(respuesta.importeSobrante ?? 0);
      if (sobrante > 0) {
        toast.success(
          `Cobro registrado (${respuesta.conciliaciones.length} cargos saldados). Quedan ${sobrante.toFixed(2)} € disponibles por conciliar.`
        );
      } else {
        toast.success('Cobro registrado y conciliado al 100%');
      }
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo completar el cobro rápido'));
    },
  });
}

export function useFacturarMes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ejecutarFacturarMes,
    onSuccess: (resumen) => {
      void queryClient.invalidateQueries({ queryKey: finanzasKeys.all });
      void queryClient.invalidateQueries({ queryKey: alumnosKeys.all });
      const importe = Number(resumen.importeTotalEmitido ?? 0).toFixed(2);
      const sufijoOmitidos =
        resumen.omitidosYaFacturados > 0
          ? ` (${resumen.omitidosYaFacturados} ya facturados omitidos)`
          : '';
      toast.success(
        `${resumen.cargosEmitidos} ${resumen.cargosEmitidos === 1 ? 'cuota emitida' : 'cuotas emitidas'} por ${importe} €${sufijoOmitidos}`
      );
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo emitir la facturación mensual'));
    },
  });
}
