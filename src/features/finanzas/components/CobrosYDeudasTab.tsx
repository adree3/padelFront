import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import type { PagoDto, MetodoPago } from '@/features/finanzas/hooks/useFinanzas';
import type { DeudorUnidadFamiliar } from '@/features/finanzas/utils/finanzasMetrics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tooltip } from '@/components/ui/Tooltip';

export interface CobrosYDeudasTabProps {
  deudores: DeudorUnidadFamiliar[];
  cargandoDeudores: boolean;
  pagosPendientes: PagoDto[];
  cargandoPagos: boolean;
  errorPagos: boolean;
  onCobrarTitular: (titularId: number) => void;
  onConciliarPago: (pago: PagoDto) => void;
  onAbrirRegistrarPagoSinAsignar: () => void;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const ETIQUETA_METODO: Record<MetodoPago, string> = {
  BIZUM: 'Bizum',
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
};

function formatearFechaHora(fechaIso: string): string {
  const [fechaParte, horaParte] = fechaIso.split('T');
  const [anio, mes, dia] = (fechaParte ?? '').split('-');
  const hora = horaParte ? horaParte.slice(0, 5) : '';
  return anio && mes && dia ? `${dia}/${mes}/${anio}${hora ? ` · ${hora}` : ''}` : fechaIso;
}

export function CobrosYDeudasTab({
  deudores,
  cargandoDeudores,
  pagosPendientes,
  cargandoPagos,
  errorPagos,
  onCobrarTitular,
  onConciliarPago,
  onAbrirRegistrarPagoSinAsignar,
}: CobrosYDeudasTabProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      {/* Bloque principal: Ranking de Familias / Alumnos con Deuda */}
      <section aria-label="Familias y alumnos con deuda" className="space-y-4 xl:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Familias y Alumnos con Deuda
            </h2>
          </div>
          <Badge variant={deudores.length > 0 ? 'warning' : 'success'}>
            {deudores.length}
          </Badge>
        </div>

        {cargandoDeudores ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            <span>Calculando saldos deudores...</span>
          </div>
        ) : deudores.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-8 w-8 text-green-700/70" aria-hidden="true" />
            <p className="font-medium text-slate-800 dark:text-slate-200">
              ¡Al día! No hay alumnos ni familias con deuda pendiente.
            </p>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {deudores.map((deudor) => {
                const { titular, deudaTotal, dependientes, cantidadDependientes, esUnidadFamiliar } =
                  deudor;
                const nombresDependientes = dependientes
                  .map((d) => `${d.nombre} ${d.apellidos}`.trim())
                  .join(', ');

                return (
                  <li
                    key={titular.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80 sm:px-5 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        nombre={titular.nombre}
                        apellidos={titular.apellidos}
                        identificador={titular.uuid}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {titular.nombre} {titular.apellidos}
                          </p>
                          {esUnidadFamiliar && (
                            <Tooltip content={`A cargo: ${nombresDependientes}`}>
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800/50">
                                <Users className="h-3 w-3" aria-hidden="true" />+{cantidadDependientes}{' '}
                                a cargo
                              </span>
                            </Tooltip>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {titular.telefono || titular.email || 'Titular financiero'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="font-display text-base font-bold tabular-nums text-amber-700 dark:text-amber-400">
                          {formateadorEuro.format(deudaTotal)}
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Pendiente
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => onCobrarTitular(titular.id)}
                        className="h-9 px-3.5 text-xs font-semibold"
                      >
                        Cobrar
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {/* Bloque secundario: Pagos por Conciliar */}
      <section aria-label="Pagos por conciliar" className="space-y-4 xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-green-800 dark:text-green-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Pagos por Conciliar
            </h2>
            <Badge variant="secondary">{pagosPendientes.length}</Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onAbrirRegistrarPagoSinAsignar}
            className="h-8 gap-1 px-2.5 text-xs font-semibold text-slate-600 hover:text-green-800 dark:text-slate-300 dark:hover:text-green-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Ingreso sin asignar
          </Button>
        </div>

        {cargandoPagos ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            <span>Cargando pagos por conciliar...</span>
          </div>
        ) : errorPagos ? (
          <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
            Error al cargar los pagos pendientes. Inténtalo de nuevo más tarde.
          </Card>
        ) : pagosPendientes.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <CreditCard className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden="true" />
            <p>No hay pagos pendientes de conciliar.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {pagosPendientes.map((pago) => {
              const total = Number(pago.importe ?? 0);
              const conciliado = Number(pago.importeConciliado ?? 0);
              const disponible = Number(pago.importeDisponible ?? total);
              const parcial = conciliado > 0;
              const pctAplicado = total > 0 ? Math.min(100, Math.round((conciliado / total) * 100)) : 0;

              return (
                <Card key={pago.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
                          {formateadorEuro.format(disponible)}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          disponibles
                        </span>
                      </div>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3 w-3 text-amber-600" aria-hidden="true" />
                        {formatearFechaHora(pago.fechaPago)}
                      </p>
                    </div>

                    <Badge variant="outline">{ETIQUETA_METODO[pago.metodoPago]}</Badge>
                  </div>

                  {parcial && (
                    <div className="mt-2.5 space-y-1">
                      <div className="flex justify-between text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        <span>Conciliado: {formateadorEuro.format(conciliado)}</span>
                        <span>Total: {formateadorEuro.format(total)}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-green-800 dark:bg-green-500"
                          style={{ width: `${pctAplicado}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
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
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        Ordenante: <strong className="font-medium">{pago.nombreOrdenanteBanco}</strong>
                      </p>
                    )}
                    {pago.referenciaExternaBanco && (
                      <p className="truncate font-mono text-[11px] text-slate-400">
                        Ref: {pago.referenciaExternaBanco}
                      </p>
                    )}
                  </div>

                  <div className="mt-3.5 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onConciliarPago(pago)}
                      className="gap-1.5"
                    >
                      <ArrowRightLeft
                        className="h-3.5 w-3.5 text-green-800 dark:text-green-400"
                        aria-hidden="true"
                      />
                      Conciliar
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default CobrosYDeudasTab;
