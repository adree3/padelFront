import { useMemo, useState } from 'react';
import { CreditCard, Loader2 } from 'lucide-react';
import {
  usePagos,
  type MetodoPago,
} from '@/features/finanzas/hooks/useFinanzas';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { cn } from '@/utils/cn';

export interface HistoricoCobrosTabProps {
  desde: string;
  hasta: string;
  etiquetaMes: string;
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

const FILTROS_METODO: { id: MetodoPago | 'TODOS'; etiqueta: string }[] = [
  { id: 'TODOS', etiqueta: 'Todos' },
  { id: 'BIZUM', etiqueta: 'Bizum' },
  { id: 'EFECTIVO', etiqueta: 'Efectivo' },
  { id: 'TRANSFERENCIA', etiqueta: 'Transferencia' },
];

function formatearFechaHora(fechaIso: string): string {
  const [fechaParte, horaParte] = fechaIso.split('T');
  const [anio, mes, dia] = (fechaParte ?? '').split('-');
  const hora = horaParte ? horaParte.slice(0, 5) : '';
  return anio && mes && dia ? `${dia}/${mes}/${anio}${hora ? ` ${hora}` : ''}` : fechaIso;
}

export function HistoricoCobrosTab({
  desde,
  hasta,
  etiquetaMes,
}: HistoricoCobrosTabProps) {
  const [filtroMetodo, setFiltroMetodo] = useState<MetodoPago | 'TODOS'>('TODOS');

  const {
    data: pagosRaw = [],
    isLoading,
    isError,
  } = usePagos({
    desde,
    hasta,
    metodoPago: filtroMetodo === 'TODOS' ? null : filtroMetodo,
  });

  const pagos = useMemo(
    () => pagosRaw.filter((pago) => pago.estado !== 'RECHAZADO'),
    [pagosRaw]
  );

  const totalPeriodo = useMemo(
    () => pagos.reduce((acc, pago) => acc + Number(pago.importe ?? 0), 0),
    [pagos]
  );

  return (
    <div className="space-y-4">
      {/* Filtros por método */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950"
          role="tablist"
          aria-label="Filtrar histórico por método de pago"
        >
          {FILTROS_METODO.map(({ id, etiqueta }) => {
            const activo = filtroMetodo === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setFiltroMetodo(id)}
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

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Total {etiquetaMes}:{' '}
          <strong className="font-display text-sm font-bold tabular-nums text-green-800 dark:text-green-400">
            {formateadorEuro.format(totalPeriodo)}
          </strong>{' '}
          ({pagos.length} {pagos.length === 1 ? 'cobro' : 'cobros'})
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando histórico de cobros...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar el histórico de cobros. Inténtalo de nuevo más tarde.
        </Card>
      ) : pagos.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <CreditCard className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p>No hay cobros registrados en {etiquetaMes} con el filtro seleccionado.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Alumno / Ordenante</TableHead>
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
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {pago.alumnoNombre || pago.nombreOrdenanteBanco || 'Sin identificar'}
                      </p>
                      {pago.alumnoNombre && pago.nombreOrdenanteBanco && (
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          Ordenante: {pago.nombreOrdenanteBanco}
                        </p>
                      )}
                    </div>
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

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <span>
              Mostrando <strong className="text-slate-700 dark:text-slate-200">{pagos.length}</strong>{' '}
              {pagos.length === 1 ? 'cobro recibido' : 'cobros recibidos'}
            </span>
            <span className="font-display text-sm font-bold tabular-nums text-slate-900 dark:text-slate-50">
              Total: {formateadorEuro.format(totalPeriodo)}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}

export default HistoricoCobrosTab;
