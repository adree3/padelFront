import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Ban,
  CalendarClock,
  CreditCard,
  Loader2,
  Plus,
  ReceiptText,
  Ticket,
  Users,
} from 'lucide-react';
import type { AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';
import { useSuscripciones } from '@/features/alumnos/hooks/useSuscripciones';
import {
  useAnularCargo,
  useCargos,
  usePagos,
  type CargoAlumnoDto,
  type EstadoPagoCargo,
  type MetodoPago,
  type OrigenCargo,
} from '@/features/finanzas/hooks/useFinanzas';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { cn } from '@/utils/cn';

export interface AlumnoFinanzasTabProps {
  alumno: AlumnoDto;
  responsablePago: AlumnoDto | null;
  onAbrirAsignarBono: () => void;
  onAbrirCobrarTitular: (titularId: number) => void;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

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
  CLASE_SUELTA: 'Clase suelta',
  CUOTA_MENSUAL: 'Cuota mensual',
  BONO: 'Bono',
  AJUSTE: 'Ajuste',
};

const ETIQUETA_METODO: Record<MetodoPago, string> = {
  BIZUM: 'Bizum',
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
};

function formatearFechaCorta(fechaIso?: string | null): string {
  if (!fechaIso) return '—';
  const [anio, mes, dia] = fechaIso.slice(0, 10).split('-');
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fechaIso;
}

function formatearFechaHora(fechaIso: string): string {
  const [fechaParte, horaParte] = fechaIso.split('T');
  const fecha = formatearFechaCorta(fechaParte);
  const hora = horaParte ? horaParte.slice(0, 5) : '';
  return hora ? `${fecha} ${hora}` : fecha;
}

export function AlumnoFinanzasTab({
  alumno,
  responsablePago,
  onAbrirAsignarBono,
  onAbrirCobrarTitular,
}: AlumnoFinanzasTabProps) {
  const navigate = useNavigate();
  const [cargoAAnular, setCargoAAnular] = useState<CargoAlumnoDto | null>(null);

  const esDependiente = alumno.responsablePagoId !== null;
  const titularId = responsablePago?.id ?? alumno.responsablePagoId ?? alumno.id;

  const { data: suscripciones = [], isLoading: cargandoSuscripciones } = useSuscripciones(alumno.id);
  const { data: cargos = [], isLoading: cargandoCargos } = useCargos({ alumnoId: titularId });
  const { data: pagosRaw = [], isLoading: cargandoPagos } = usePagos({ alumnoId: titularId });
  const anularCargo = useAnularCargo();

  const pagos = useMemo(
    () => pagosRaw.filter((p) => p.estado !== 'RECHAZADO').slice(0, 10),
    [pagosRaw]
  );

  const handleConfirmarAnular = () => {
    if (!cargoAAnular) return;
    anularCargo.mutate(cargoAAnular.id, {
      onSuccess: () => setCargoAAnular(null),
    });
  };

  return (
    <div className="space-y-6">
      {/* Banner familiar si el alumno es dependiente */}
      {esDependiente && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div className="text-xs text-amber-950 dark:text-amber-200">
              <p className="font-semibold">Facturación consolidada en el pagador habitual</p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                Los cargos y pagos de este alumno se gestionan bajo{' '}
                <strong>
                  {responsablePago
                    ? `${responsablePago.nombre} ${responsablePago.apellidos}`
                    : alumno.pagadorHabitualNombre || 'el titular asignado'}
                </strong>
                . A continuación se muestra el extracto de dicho titular.
              </p>
            </div>
          </div>

          {responsablePago && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(`/alumnos/${responsablePago.uuid}`)}
              className="shrink-0 bg-white dark:bg-slate-900"
            >
              <span>Abrir ficha del pagador</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {/* Bloque 1: Bonos y Suscripciones activas */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Ticket className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Bonos y Suscripciones activas
            </CardTitle>
            <CardDescription>
              Créditos disponibles reales (descontando reservas futuras) y mensualidades vigentes
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onAbrirAsignarBono}>
            <Plus className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Asignar Bono / Cuota
          </Button>
        </CardHeader>

        <CardContent>
          {cargandoSuscripciones ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando bonos y suscripciones...</span>
            </div>
          ) : suscripciones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
              Este alumno no tiene bonos prepago ni mensualidades activas.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {suscripciones.map((sub) => {
                const esBono = sub.tipo === 'BONO' && sub.clasesTotalesBono !== null;
                const totales = Math.max(1, sub.clasesTotalesBono ?? 1);
                const restantes = Math.max(0, sub.clasesRestantesBono ?? 0);
                const disponiblesReales = sub.creditosDisponiblesReales ?? restantes;
                const reservadas = Math.max(0, restantes - disponiblesReales);
                const pctRestante = Math.min(100, Math.round((restantes / totales) * 100));

                return (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {sub.servicioNombre}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          Desde {formatearFechaCorta(sub.fechaInicio)} ·{' '}
                          {formateadorEuro.format(Number(sub.precioAcordado ?? 0))}
                        </p>
                      </div>
                      <Badge variant={esBono ? 'default' : 'secondary'}>
                        {esBono ? 'Bono' : 'Mensualidad'}
                      </Badge>
                    </div>

                    {esBono && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                            {restantes} de {sub.clasesTotalesBono} clases restantes
                          </span>
                          <span className="text-[11px] font-medium tabular-nums text-green-800 dark:text-green-400">
                            {disponiblesReales} libres reales
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-green-800 transition-all dark:bg-green-500"
                            style={{ width: `${pctRestante}%` }}
                          />
                        </div>
                        {reservadas > 0 && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-400">
                            {reservadas} {reservadas === 1 ? 'clase reservada' : 'clases reservadas'} en
                            próximas sesiones programadas.
                          </p>
                        )}
                      </div>
                    )}

                    {sub.fechaFinCaducidad && (
                      <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <CalendarClock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        Caduca el {formatearFechaCorta(sub.fechaFinCaducidad)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bloque 2: Listado de Cargos */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ReceiptText className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Cargos emitidos ({cargos.length})
          </CardTitle>
          <CardDescription>
            Cuotas mensuales, bonos y clases sueltas facturadas al titular
          </CardDescription>
        </CardHeader>

        {cargandoCargos ? (
          <CardContent className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
            <span>Cargando cargos...</span>
          </CardContent>
        ) : cargos.length === 0 ? (
          <CardContent>
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
              No hay cargos registrados para este titular todavía.
            </div>
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Pendiente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cargos.map((cargo) => {
                const pendiente = Number(cargo.importePendiente ?? 0);
                const esCobrable =
                  (cargo.estadoPago === 'PENDIENTE' || cargo.estadoPago === 'PARCIAL') &&
                  pendiente > 0;
                const esAnulable = cargo.estadoPago === 'PENDIENTE';

                return (
                  <TableRow key={cargo.id}>
                    <TableCell className="whitespace-nowrap text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                      {formatearFechaCorta(cargo.fechaEmision)}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate text-sm text-slate-800 dark:text-slate-200">
                      {cargo.concepto}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{ETIQUETA_ORIGEN[cargo.origenTipo]}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium tabular-nums text-slate-700 dark:text-slate-300">
                      {formateadorEuro.format(Number(cargo.importeTotal ?? 0))}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-right text-sm font-bold tabular-nums',
                        pendiente > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {formateadorEuro.format(pendiente)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={VARIANTE_ESTADO_CARGO[cargo.estadoPago]}>
                        {ETIQUETA_ESTADO_CARGO[cargo.estadoPago]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {esCobrable || esAnulable ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {esCobrable && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onAbrirCobrarTitular(titularId)}
                              className="h-7 px-2.5 text-xs font-semibold text-green-800 hover:bg-green-800 hover:text-white dark:text-green-400"
                            >
                              Cobrar
                            </Button>
                          )}
                          {esAnulable && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setCargoAAnular(cargo)}
                              className="h-7 px-2 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Anular
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Bloque 3: Extracto de Últimos pagos registrados */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Últimos pagos registrados
          </CardTitle>
          <CardDescription>
            Ingresos recibidos del titular (Bizum, efectivo o transferencia)
          </CardDescription>
        </CardHeader>

        {cargandoPagos ? (
          <CardContent className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
            <span>Cargando pagos...</span>
          </CardContent>
        ) : pagos.length === 0 ? (
          <CardContent>
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
              No hay pagos registrados para este titular todavía.
            </div>
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Referencia</TableHead>
                <TableHead className="text-right">Importe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagos.map((pago) => (
                <TableRow key={pago.id}>
                  <TableCell className="whitespace-nowrap text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                    {formatearFechaHora(pago.fechaPago)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{ETIQUETA_METODO[pago.metodoPago]}</Badge>
                      {pago.estado === 'PENDIENTE' && Number(pago.importeDisponible ?? 0) > 0 && (
                        <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                          {formateadorEuro.format(Number(pago.importeDisponible))} sin conciliar
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {pago.referenciaExternaBanco || '—'}
                  </TableCell>
                  <TableCell className="text-right font-display text-sm font-bold tabular-nums text-green-800 dark:text-green-400">
                    {formateadorEuro.format(Number(pago.importe ?? 0))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(cargoAAnular)}
        onClose={() => setCargoAAnular(null)}
        onConfirm={handleConfirmarAnular}
        variant="danger"
        title="Anular cargo pendiente"
        description={
          cargoAAnular
            ? `El cargo "${cargoAAnular.concepto}" por ${formateadorEuro.format(
                Number(cargoAAnular.importeTotal ?? 0)
              )} pasará a ANULADO y se revertirá su importe en el saldo del titular.`
            : ''
        }
        confirmLabel="Sí, anular cargo"
        isLoading={anularCargo.isPending}
      />
    </div>
  );
}

export default AlumnoFinanzasTab;
