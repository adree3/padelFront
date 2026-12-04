import { useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  CreditCard,
  Loader2,
  Plus,
  ReceiptText,
  User,
  Wallet,
} from 'lucide-react';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import {
  useCargosPendientes,
  usePagosPendientes,
  type EstadoPago,
  type EstadoPagoCargo,
  type MetodoPago,
  type OrigenCargo,
  type PagoDto,
} from '@/features/finanzas/hooks/useFinanzas';
import { RegistrarPagoSheet } from '@/features/finanzas/components/RegistrarPagoSheet';
import { ConciliarPagoSheet } from '@/features/finanzas/components/ConciliarPagoSheet';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const ETIQUETA_METODO: Record<MetodoPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  BIZUM: 'Bizum',
  TARJETA: 'Tarjeta',
};

const ETIQUETA_ESTADO_PAGO: Record<EstadoPago, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADO: 'Confirmado',
  RECHAZADO: 'Rechazado',
};

const VARIANTE_ESTADO_PAGO: Record<EstadoPago, BadgeVariant> = {
  PENDIENTE: 'warning',
  CONFIRMADO: 'success',
  RECHAZADO: 'destructive',
};

const ETIQUETA_ESTADO_CARGO: Record<EstadoPagoCargo, string> = {
  PENDIENTE: 'Pendiente',
  PARCIAL: 'Parcial',
  PAGADO: 'Pagado',
  ANULADO: 'Anulado',
};

const VARIANTE_ESTADO_CARGO: Record<EstadoPagoCargo, BadgeVariant> = {
  PENDIENTE: 'warning',
  PARCIAL: 'warning',
  PAGADO: 'success',
  ANULADO: 'destructive',
};

const ETIQUETA_ORIGEN: Record<OrigenCargo, string> = {
  MANUAL: 'Manual',
  MENSUALIDAD: 'Mensualidad',
  BONO: 'Bono',
};

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

function formatearFecha(fechaIso: string): string {
  return fechaIso.replace('T', ' ').slice(0, 16);
}

export function FinanzasPage() {
  const [isRegistrarPagoOpen, setIsRegistrarPagoOpen] = useState(false);
  const [pagoParaConciliar, setPagoParaConciliar] = useState<PagoDto | null>(null);
  const [alumnoFiltroId, setAlumnoFiltroId] = useState<string>('');

  const alumnoIdNumerico = /^\d+$/.test(alumnoFiltroId) ? Number(alumnoFiltroId) : null;

  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();
  const {
    data: pagosPendientes = [],
    isLoading: cargandoPagos,
    isError: errorPagos,
  } = usePagosPendientes();
  const {
    data: cargosPendientes = [],
    isLoading: cargandoCargos,
    isError: errorCargos,
  } = useCargosPendientes(alumnoIdNumerico);

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Finanzas y Conciliaciones
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Registra ingresos recibidos y concílialos frente a los cargos pendientes de tus alumnos
          </p>
        </div>

        <Button variant="primary" onClick={() => setIsRegistrarPagoOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Registrar Pago
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        {/* Columna Izquierda: Pagos pendientes de conciliar */}
        <section aria-label="Pagos pendientes de conciliar" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-green-800 dark:text-green-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Pagos por Conciliar
              </h2>
            </div>
            <Badge variant="secondary">{pagosPendientes.length}</Badge>
          </div>

          {cargandoPagos ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando pagos pendientes...</span>
            </div>
          ) : errorPagos ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al cargar los pagos pendientes. Inténtalo de nuevo más tarde.
            </Card>
          ) : pagosPendientes.length === 0 ? (
            <Card className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              <CreditCard className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p>No hay pagos pendientes de conciliar en este momento.</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {pagosPendientes.map((pago) => (
                <Card key={pago.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="text-xl font-bold tabular-nums">
                        {formateadorEuro.format(Number(pago.importe ?? 0))}
                      </CardTitle>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="outline">{ETIQUETA_METODO[pago.metodoPago]}</Badge>
                        <Badge variant={VARIANTE_ESTADO_PAGO[pago.estado]}>
                          {ETIQUETA_ESTADO_PAGO[pago.estado]}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                      <span>{formatearFecha(pago.fechaPago)}</span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      {pago.alumnoNombre ? (
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {pago.alumnoNombre}
                        </span>
                      ) : (
                        <span className="italic text-amber-700 dark:text-amber-400">
                          Alumno sin identificar
                        </span>
                      )}
                    </div>

                    {pago.nombreOrdenanteBanco && (
                      <p>
                        <span className="text-slate-400">Ordenante:</span>{' '}
                        <span className="font-medium">{pago.nombreOrdenanteBanco}</span>
                      </p>
                    )}

                    {pago.referenciaExternaBanco && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Ref: {pago.referenciaExternaBanco}
                      </p>
                    )}
                  </CardContent>

                  <CardFooter className="border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setPagoParaConciliar(pago)}
                    >
                      <ArrowRightLeft
                        className="h-4 w-4 text-green-800 dark:text-green-400"
                        aria-hidden="true"
                      />
                      Conciliar
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Columna Derecha: Deudas / Cargos Pendientes por Alumno */}
        <section aria-label="Cargos pendientes por alumno" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText className="h-5 w-5 text-amber-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Deudas y Cargos Pendientes
              </h2>
            </div>
            {alumnoIdNumerico && <Badge variant="warning">{cargosPendientes.length}</Badge>}
          </div>

          <Card className="p-4">
            <div className="space-y-1.5">
              <Label htmlFor="filtro-alumno-deudas">Filtrar deudas por alumno</Label>
              <select
                id="filtro-alumno-deudas"
                value={alumnoFiltroId}
                disabled={cargandoAlumnos}
                onChange={(event) => setAlumnoFiltroId(event.target.value)}
                className={selectClasses}
              >
                <option value="">
                  {cargandoAlumnos ? 'Cargando alumnos...' : 'Selecciona un alumno para ver deudas'}
                </option>
                {alumnos.map((alumno) => (
                  <option key={alumno.id} value={alumno.id}>
                    {alumno.nombre} {alumno.apellidos}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {!alumnoIdNumerico ? (
            <Card className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              <User className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p>Selecciona un alumno en el filtro superior para consultar sus cargos pendientes.</p>
            </Card>
          ) : cargandoCargos ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando deudas del alumno...</span>
            </div>
          ) : errorCargos ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al consultar los cargos pendientes de este alumno.
            </Card>
          ) : cargosPendientes.length === 0 ? (
            <Card className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              <ReceiptText className="h-7 w-7 text-green-700/60" aria-hidden="true" />
              <p>Este alumno está al corriente de pago. No tiene cargos pendientes.</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {cargosPendientes.map((cargo) => (
                <Card key={cargo.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="text-base leading-snug">{cargo.concepto}</CardTitle>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="secondary">{ETIQUETA_ORIGEN[cargo.origenTipo]}</Badge>
                        <Badge variant={VARIANTE_ESTADO_CARGO[cargo.estadoPago]}>
                          {ETIQUETA_ESTADO_CARGO[cargo.estadoPago]}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>Emitido el {formatearFecha(cargo.fechaEmision)}</span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Total</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formateadorEuro.format(Number(cargo.importeTotal ?? 0))}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Pagado</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-green-800 dark:text-green-400">
                          {formateadorEuro.format(Number(cargo.importePagado ?? 0))}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Pendiente</p>
                        <p className="mt-0.5 font-bold tabular-nums text-amber-600 dark:text-amber-500">
                          {formateadorEuro.format(Number(cargo.importePendiente ?? 0))}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      <RegistrarPagoSheet
        isOpen={isRegistrarPagoOpen}
        onClose={() => setIsRegistrarPagoOpen(false)}
      />

      <ConciliarPagoSheet
        isOpen={Boolean(pagoParaConciliar)}
        onClose={() => setPagoParaConciliar(null)}
        pagoId={pagoParaConciliar?.id ?? 0}
        importeDisponible={Number(pagoParaConciliar?.importe ?? 0)}
        alumnoIdInicial={pagoParaConciliar?.alumnoId ?? null}
        pagoResumen={
          pagoParaConciliar
            ? `${ETIQUETA_METODO[pagoParaConciliar.metodoPago]} · ${formatearFecha(pagoParaConciliar.fechaPago)}`
            : undefined
        }
      />
    </div>
  );
}

export default FinanzasPage;
