import { useState } from 'react';
import { Ban, Loader2, ReceiptText } from 'lucide-react';
import {
  useAnularCargo,
  useCargos,
  type CargoAlumnoDto,
  type EstadoPagoCargo,
  type OrigenCargo,
} from '@/features/finanzas/hooks/useFinanzas';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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

export interface CargosEmitidosTabProps {
  onCobrarTitular: (titularId: number) => void;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const ETIQUETA_ESTADO: Record<EstadoPagoCargo, string> = {
  PENDIENTE: 'Pendiente',
  PARCIAL: 'Parcial',
  PAGADO: 'Pagado',
  ANULADO: 'Anulado',
};

const VARIANTE_ESTADO: Record<EstadoPagoCargo, BadgeVariant> = {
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

const FILTROS_ESTADO: { id: EstadoPagoCargo | 'TODOS'; etiqueta: string }[] = [
  { id: 'TODOS', etiqueta: 'Todos' },
  { id: 'PENDIENTE', etiqueta: 'Pendiente' },
  { id: 'PARCIAL', etiqueta: 'Parcial' },
  { id: 'PAGADO', etiqueta: 'Pagado' },
  { id: 'ANULADO', etiqueta: 'Anulado' },
];

function formatearFechaCorta(fechaIso: string): string {
  const [anio, mes, dia] = fechaIso.slice(0, 10).split('-');
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fechaIso;
}

export function CargosEmitidosTab({ onCobrarTitular }: CargosEmitidosTabProps) {
  const [filtroEstado, setFiltroEstado] = useState<EstadoPagoCargo | 'TODOS'>('TODOS');
  const [filtroOrigen, setFiltroOrigen] = useState<OrigenCargo | 'TODOS'>('TODOS');
  const [cargoAAnular, setCargoAAnular] = useState<CargoAlumnoDto | null>(null);

  const anularCargo = useAnularCargo();

  const {
    data: cargos = [],
    isLoading,
    isError,
  } = useCargos({
    estado: filtroEstado === 'TODOS' ? null : filtroEstado,
    origen: filtroOrigen === 'TODOS' ? null : filtroOrigen,
  });

  const handleConfirmarAnular = () => {
    if (!cargoAAnular) return;
    anularCargo.mutate(cargoAAnular.id, {
      onSuccess: () => setCargoAAnular(null),
    });
  };

  return (
    <div className="space-y-4">
      {/* Filtros estado + origen */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950"
          role="tablist"
          aria-label="Filtrar cargos por estado"
        >
          {FILTROS_ESTADO.map(({ id, etiqueta }) => {
            const activo = filtroEstado === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setFiltroEstado(id)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                  activo
                    ? 'bg-white text-green-900 shadow-sm dark:bg-slate-800 dark:text-green-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                )}
              >
                {etiqueta}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filtrar cargos por origen"
          value={filtroOrigen}
          onChange={(e) => setFiltroOrigen(e.target.value as OrigenCargo | 'TODOS')}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="TODOS">Todos los orígenes</option>
          <option value="CUOTA_MENSUAL">Cuota mensual</option>
          <option value="CLASE_SUELTA">Clase suelta</option>
          <option value="BONO">Bono</option>
          <option value="AJUSTE">Ajuste</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando cargos emitidos...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar los cargos emitidos. Inténtalo de nuevo más tarde.
        </Card>
      ) : cargos.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <ReceiptText className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p>No hay cargos que coincidan con los filtros seleccionados.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Titular</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Pendiente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acción</TableHead>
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
                    <TableCell className="whitespace-nowrap text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {cargo.alumnoNombre}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate text-sm text-slate-700 dark:text-slate-300">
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
                      <Badge variant={VARIANTE_ESTADO[cargo.estadoPago]}>
                        {ETIQUETA_ESTADO[cargo.estadoPago]}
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
                              onClick={() => onCobrarTitular(cargo.alumnoId)}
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
        </Card>
      )}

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
              )} pasará a ANULADO y se revertirá sobre el saldo de ${cargoAAnular.alumnoNombre}.`
            : ''
        }
        confirmLabel="Sí, anular cargo"
        isLoading={anularCargo.isPending}
      />
    </div>
  );
}

export default CargosEmitidosTab;
