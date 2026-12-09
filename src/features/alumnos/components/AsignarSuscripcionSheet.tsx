import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  CreditCard,
  Euro,
  Info,
  Layers,
  Ticket,
} from 'lucide-react';
import { toast } from 'sonner';
import { useServicios, type ServicioDto } from '@/features/servicios/hooks/useServicios';
import { useCrearSuscripcion } from '@/features/alumnos/hooks/useSuscripciones';
import { useCobroRapido, type MetodoPago } from '@/features/finanzas/hooks/useFinanzas';
import type { AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const METODOS_PAGO: { valor: MetodoPago; etiqueta: string }[] = [
  { valor: 'BIZUM', etiqueta: 'Bizum' },
  { valor: 'EFECTIVO', etiqueta: 'Efectivo' },
  { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia' },
];

function obtenerHoyIso(): string {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface AsignarSuscripcionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  alumno: AlumnoDto | null;
  responsablePagoNombre?: string | null;
}

export function AsignarSuscripcionSheet({
  isOpen,
  onClose,
  alumno,
  responsablePagoNombre = null,
}: AsignarSuscripcionSheetProps) {
  const { data: servicios = [], isLoading: cargandoServicios } = useServicios();
  const crearSuscripcion = useCrearSuscripcion();
  const cobroRapido = useCobroRapido();

  const serviciosAsignables = useMemo(
    () =>
      servicios.filter(
        (s) =>
          s.activo &&
          (s.tipoFacturacion === 'BONO_CLASES' || s.tipoFacturacion === 'CUOTA_MENSUAL')
      ),
    [servicios]
  );

  const bonosInactivosCount = useMemo(
    () =>
      servicios.filter((s) => !s.activo && s.tipoFacturacion === 'BONO_CLASES').length,
    [servicios]
  );

  const hayBonosActivos = useMemo(
    () => serviciosAsignables.some((s) => s.tipoFacturacion === 'BONO_CLASES'),
    [serviciosAsignables]
  );

  const inicializadoEnAperturaRef = useRef(false);
  const [servicioSeleccionadoId, setServicioSeleccionadoId] = useState<number | null>(null);
  const [precioAcordado, setPrecioAcordado] = useState('');
  const [fechaInicio, setFechaInicio] = useState(obtenerHoyIso());
  const [generarCargo, setGenerarCargo] = useState(true);
  const [cobrarAhora, setCobrarAhora] = useState(false);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('BIZUM');
  const [referencia, setReferencia] = useState('');
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);
  const [bonoCreadoConCobroFallido, setBonoCreadoConCobroFallido] = useState(false);

  const servicioSeleccionado: ServicioDto | null = useMemo(
    () => serviciosAsignables.find((s) => s.id === servicioSeleccionadoId) ?? null,
    [serviciosAsignables, servicioSeleccionadoId]
  );

  useEffect(() => {
    if (!isOpen) {
      inicializadoEnAperturaRef.current = false;
      return;
    }

    if (!inicializadoEnAperturaRef.current) {
      setFechaInicio(obtenerHoyIso());
      setGenerarCargo(true);
      setCobrarAhora(false);
      setMetodoPago('BIZUM');
      setReferencia('');
      setErrorValidacion(null);
      setBonoCreadoConCobroFallido(false);
    }

    if (serviciosAsignables.length > 0 && !inicializadoEnAperturaRef.current) {
      const preferido =
        alumno?.modalidadPagoDefecto === 'BONO'
          ? serviciosAsignables.find((s) => s.tipoFacturacion === 'BONO_CLASES')
          : alumno?.modalidadPagoDefecto === 'CUOTA_MENSUAL'
            ? serviciosAsignables.find((s) => s.tipoFacturacion === 'CUOTA_MENSUAL')
            : null;
      const inicial = preferido ?? serviciosAsignables[0];
      setServicioSeleccionadoId(inicial.id);
      setPrecioAcordado(String(inicial.precio));
      inicializadoEnAperturaRef.current = true;
    } else if (serviciosAsignables.length === 0 && !cargandoServicios) {
      setServicioSeleccionadoId(null);
      setPrecioAcordado('');
      inicializadoEnAperturaRef.current = true;
    }
  }, [isOpen, serviciosAsignables, cargandoServicios, alumno?.modalidadPagoDefecto]);

  const handleSeleccionarServicio = (servicio: ServicioDto) => {
    setServicioSeleccionadoId(servicio.id);
    setPrecioAcordado(String(servicio.precio));
    setErrorValidacion(null);
  };

  const precioNumerico = Number(precioAcordado);
  const puedeCobrarAhora =
    generarCargo && !Number.isNaN(precioNumerico) && precioNumerico > 0;
  const isSubmitting = crearSuscripcion.isPending || cobroRapido.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alumno || bonoCreadoConCobroFallido) return;

    if (!servicioSeleccionado) {
      setErrorValidacion('Selecciona un bono o cuota mensual del catálogo');
      return;
    }
    if (!fechaInicio) {
      setErrorValidacion('La fecha de inicio es obligatoria');
      return;
    }
    if (precioAcordado.trim() === '' || Number.isNaN(precioNumerico) || precioNumerico < 0) {
      setErrorValidacion('Introduce un precio acordado válido (≥ 0)');
      return;
    }

    setErrorValidacion(null);

    let suscripcionCreada;
    try {
      suscripcionCreada = await crearSuscripcion.mutateAsync({
        alumnoId: alumno.id,
        servicioId: servicioSeleccionado.id,
        fechaInicio,
        precioAcordado: precioNumerico,
        generarCargo,
      });
    } catch {
      // El hook useCrearSuscripcion ya muestra el error del backend
      return;
    }

    if (cobrarAhora && puedeCobrarAhora && suscripcionCreada.cargoGeneradoId) {
      try {
        await cobroRapido.mutateAsync({
          alumnoId: alumno.id,
          importe: precioNumerico,
          metodoPago,
          referenciaExternaBanco: referencia.trim() ? referencia.trim() : null,
          cargoIds: [suscripcionCreada.cargoGeneradoId],
        });
      } catch {
        setBonoCreadoConCobroFallido(true);
        toast.warning('Bono creado, pero el cobro falló; cóbralo desde Finanzas');
        return;
      }
    }

    onClose();
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Asignar Bono o Suscripción"
      description={
        alumno
          ? `Asigna un bono de clases o mensualidad a ${alumno.nombre} ${alumno.apellidos}.`
          : 'Asigna un servicio al alumno.'
      }
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Selector de servicio */}
          <div className="space-y-2">
            <Label>1. Elige un bono o cuota mensual *</Label>
            {cargandoServicios ? (
              <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            ) : serviciosAsignables.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                No tienes servicios activos de tipo <strong>Bono de clases</strong> o{' '}
                <strong>Cuota mensual</strong>. Crea uno primero en el apartado <em>Servicios</em>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {serviciosAsignables.map((servicio) => {
                  const activo = servicio.id === servicioSeleccionadoId;
                  return (
                    <button
                      key={servicio.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSeleccionarServicio(servicio)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                        activo
                          ? 'border-green-800 bg-green-50/80 ring-1 ring-green-800/20 dark:border-green-500 dark:bg-green-950/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                      )}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {servicio.nombre}
                          </span>
                          <Badge variant={servicio.tipoFacturacion === 'BONO_CLASES' ? 'default' : 'secondary'}>
                            {servicio.tipoFacturacion === 'BONO_CLASES' ? 'Bono' : 'Mensualidad'}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                          {servicio.numeroClasesIncluidas !== null && (
                            <span className="inline-flex items-center gap-1">
                              <Layers className="h-3 w-3 text-green-800 dark:text-green-400" aria-hidden="true" />
                              {servicio.numeroClasesIncluidas} clases
                            </span>
                          )}
                          {servicio.diasPorSemana !== null && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-green-800 dark:text-green-400" aria-hidden="true" />
                              {servicio.diasPorSemana}{' '}
                              {servicio.diasPorSemana === 1 ? 'día/sem' : 'días/sem'}
                            </span>
                          )}
                          {servicio.diasCaducidad !== null && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarClock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                              Caduca en {servicio.diasCaducidad} días
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                        {formateadorEuro.format(Number(servicio.precio))}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {alumno?.modalidadPagoDefecto === 'BONO' && !hayBonosActivos && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-200">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  Este alumno tiene modalidad <strong>Bono de clases</strong>, pero no hay ningún
                  bono activo disponible
                  {bonosInactivosCount > 0
                    ? ` (tienes ${bonosInactivosCount} ${bonosInactivosCount === 1 ? 'bono desactivado' : 'bonos desactivados'} en Servicios)`
                    : '. Crea o activa un bono en Servicios primero'}
                  .
                </span>
              </div>
            )}

            {alumno?.modalidadPagoDefecto === 'BONO' &&
              servicioSeleccionado?.tipoFacturacion === 'CUOTA_MENSUAL' &&
              hayBonosActivos && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>
                    Estás asignando una <strong>Mensualidad</strong> (no añade créditos de bono).
                  </span>
                </div>
              )}
          </div>

          {/* Precio acordado y fecha de inicio */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sub-precio">Precio acordado (€) *</Label>
              <div className="relative">
                <Euro
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="sub-precio"
                  type="number"
                  step="0.01"
                  min={0}
                  value={precioAcordado}
                  onChange={(e) => setPrecioAcordado(e.target.value)}
                  className="pl-9 tabular-nums"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-fecha-inicio">Fecha de inicio *</Label>
              <div className="relative">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="sub-fecha-inicio"
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="pl-9 tabular-nums"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          {/* Aviso pagador familiar */}
          {generarCargo && alumno?.responsablePagoId !== null && responsablePagoNombre && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                El cargo se emitirá al responsable de pago habitual:{' '}
                <strong>{responsablePagoNombre}</strong>.
              </span>
            </div>
          )}

          {/* Bloque Finanzas: Generar cargo + Cobrar ahora */}
          <div className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Generar cargo en Finanzas
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Crea automáticamente el cargo pendiente y actualiza el saldo
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={generarCargo}
                disabled={isSubmitting}
                onClick={() => {
                  const next = !generarCargo;
                  setGenerarCargo(next);
                  if (!next) setCobrarAhora(false);
                }}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                  generarCargo ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                    generarCargo ? 'translate-x-4' : 'translate-x-0.5'
                  )}
                />
              </button>
            </div>

            {puedeCobrarAhora && (
              <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Cobrar ahora mismo
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Registra y concilia el pago al instante ({formateadorEuro.format(precioNumerico)})
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cobrarAhora}
                    disabled={isSubmitting}
                    onClick={() => setCobrarAhora((v) => !v)}
                    className={cn(
                      'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                      cobrarAhora ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                        cobrarAhora ? 'translate-x-4' : 'translate-x-0.5'
                      )}
                    />
                  </button>
                </div>

                {cobrarAhora && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-3 gap-2">
                      {METODOS_PAGO.map((m) => {
                        const activo = metodoPago === m.valor;
                        return (
                          <button
                            key={m.valor}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => setMetodoPago(m.valor)}
                            className={cn(
                              'rounded-lg border py-2 text-xs font-semibold transition-all',
                              activo
                                ? 'border-green-800 bg-green-800 text-white dark:border-green-600 dark:bg-green-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-green-800/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            )}
                          >
                            {m.etiqueta}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="sub-ref" className="text-xs">
                        Referencia de pago (opcional)
                      </Label>
                      <Input
                        id="sub-ref"
                        placeholder="Ej. Bizum recibido en pista"
                        value={referencia}
                        onChange={(e) => setReferencia(e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {errorValidacion && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorValidacion}</p>
          )}

          {bonoCreadoConCobroFallido && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                Bono creado y cargo emitido correctamente, pero el cobro rápido falló. Cóbralo
                desde el apartado <strong>Finanzas</strong> para no duplicar el bono.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            {bonoCreadoConCobroFallido ? 'Cerrar' : 'Cancelar'}
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={serviciosAsignables.length === 0 || bonoCreadoConCobroFallido}
            className="min-w-[165px]"
          >
            {cobrarAhora && puedeCobrarAhora ? (
              <>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                <span>Asignar y Cobrar</span>
              </>
            ) : (
              <>
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Asignar servicio</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default AsignarSuscripcionSheet;
