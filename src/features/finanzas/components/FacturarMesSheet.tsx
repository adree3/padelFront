import { useEffect, useMemo, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Euro,
  Loader2,
  ReceiptText,
  Users,
} from 'lucide-react';
import {
  useFacturarMes,
  usePreviewFacturarMes,
  type FacturarMesItemRequest,
  type ModoCalculoFacturacionMes,
} from '@/features/finanzas/hooks/useFinanzas';
import { obtenerMesIso } from '@/features/finanzas/utils/finanzasMetrics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

function desplazarMesIso(mesIso: string, deltaMeses: number): string {
  const [anioStr, mesStr] = mesIso.split('-');
  const fecha = new Date(Number(anioStr), Number(mesStr) - 1 + deltaMeses, 1);
  return obtenerMesIso(fecha);
}

function formatearMesEtiqueta(mesIso: string): string {
  const [anioStr, mesStr] = mesIso.split('-');
  const idx = Number(mesStr) - 1;
  return `${NOMBRES_MESES[idx] ?? mesStr} ${anioStr}`;
}

export interface FacturarMesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  mesInicial: string;
}

export function FacturarMesSheet({ isOpen, onClose, mesInicial }: FacturarMesSheetProps) {
  const [mesSeleccionado, setMesSeleccionado] = useState(mesInicial);
  const [modoCalculo, setModoCalculo] = useState<ModoCalculoFacturacionMes>('SESIONES_REALES');
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [importesEditados, setImportesEditados] = useState<Record<number, string>>({});

  useEffect(() => {
    if (isOpen) {
      setMesSeleccionado(mesInicial);
    }
  }, [isOpen, mesInicial]);

  const {
    data: preview,
    isLoading,
    isFetching,
    isError,
  } = usePreviewFacturarMes(mesSeleccionado, modoCalculo, isOpen);
  const facturarMes = useFacturarMes();

  useEffect(() => {
    if (!preview) return;
    const pendientes = new Set<number>();
    const importes: Record<number, string> = {};
    for (const item of preview.items) {
      importes[item.alumnoId] = Number(item.importeSugerido ?? 0).toFixed(2);
      if (!item.yaFacturado) {
        pendientes.add(item.alumnoId);
      }
    }
    setSeleccionados(pendientes);
    setImportesEditados(importes);
  }, [preview]);

  const items = preview?.items ?? [];
  const itemsPendientes = useMemo(() => items.filter((item) => !item.yaFacturado), [items]);

  const todosPendientesSeleccionados =
    itemsPendientes.length > 0 &&
    itemsPendientes.every((item) => seleccionados.has(item.alumnoId));

  const toggleSeleccion = (alumnoId: number) => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(alumnoId)) {
        next.delete(alumnoId);
      } else {
        next.add(alumnoId);
      }
      return next;
    });
  };

  const toggleTodosPendientes = () => {
    if (todosPendientesSeleccionados) {
      setSeleccionados(new Set());
    } else {
      setSeleccionados(new Set(itemsPendientes.map((item) => item.alumnoId)));
    }
  };

  const resumenSeleccion = useMemo(() => {
    let count = 0;
    let total = 0;
    let hayImporteInvalido = false;

    for (const item of items) {
      if (item.yaFacturado || !seleccionados.has(item.alumnoId)) continue;
      count += 1;
      const raw = importesEditados[item.alumnoId] ?? String(item.importeSugerido);
      const val = Number(raw);
      if (raw.trim() === '' || Number.isNaN(val) || val <= 0) {
        hayImporteInvalido = true;
      } else {
        total += val;
      }
    }

    return { count, total, hayImporteInvalido };
  }, [items, seleccionados, importesEditados]);

  const handleEmitir = () => {
    if (resumenSeleccion.count === 0 || resumenSeleccion.hayImporteInvalido) return;

    const payloadItems: FacturarMesItemRequest[] = [];
    for (const item of items) {
      if (item.yaFacturado || !seleccionados.has(item.alumnoId)) continue;
      const raw = importesEditados[item.alumnoId] ?? String(item.importeSugerido);
      const importeFinal = Number(raw);
      if (Number.isNaN(importeFinal) || importeFinal <= 0) continue;

      payloadItems.push({
        alumnoId: item.alumnoId,
        importeFinal,
        concepto: item.conceptoSugerido,
      });
    }

    if (payloadItems.length === 0) return;

    facturarMes.mutate(
      {
        mes: mesSeleccionado,
        items: payloadItems,
      },
      {
        onSuccess: () => onClose(),
      }
    );
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Facturar Mes"
      description="Previsualiza y emite en un clic las cuotas mensuales de tus alumnos con grupos fijos o suscripción."
      className="sm:max-w-2xl"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Controles superiores: Mes + Modo de cálculo */}
        <div className="space-y-3 border-b border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Selector de mes */}
            <div className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white px-1.5 py-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Mes anterior"
                disabled={facturarMes.isPending}
                onClick={() => setMesSeleccionado((prev) => desplazarMesIso(prev, -1))}
                className="h-7 w-7 p-0 text-slate-600 dark:text-slate-300"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <span className="min-w-[130px] text-center font-display text-xs font-semibold capitalize text-slate-800 dark:text-slate-100">
                {formatearMesEtiqueta(mesSeleccionado)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Mes siguiente"
                disabled={facturarMes.isPending}
                onClick={() => setMesSeleccionado((prev) => desplazarMesIso(prev, 1))}
                className="h-7 w-7 p-0 text-slate-600 dark:text-slate-300"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {/* Selector de modo */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                disabled={facturarMes.isPending}
                onClick={() => setModoCalculo('SESIONES_REALES')}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                  modoCalculo === 'SESIONES_REALES'
                    ? 'bg-white text-green-900 shadow-sm dark:bg-slate-900 dark:text-green-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                Clases reales del mes
              </button>
              <button
                type="button"
                disabled={facturarMes.isPending}
                onClick={() => setModoCalculo('TARIFA_PLANA_4_SEM')}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                  modoCalculo === 'TARIFA_PLANA_4_SEM'
                    ? 'bg-white text-green-900 shadow-sm dark:bg-slate-900 dark:text-green-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                Tarifa plana ×4
              </button>
            </div>
          </div>

          {itemsPendientes.length > 0 && (
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={todosPendientesSeleccionados}
                  onChange={toggleTodosPendientes}
                  disabled={facturarMes.isPending}
                  className="h-4 w-4 rounded border-slate-300 text-green-800 focus:ring-green-800"
                />
                <span>
                  Seleccionar todos los pendientes ({itemsPendientes.length})
                </span>
              </label>

              {preview && preview.yaFacturadosCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-green-700 dark:text-green-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {preview.yaFacturadosCount} ya facturados
                </span>
              )}
            </div>
          )}
        </div>

        {/* Lista de cuotas previsualizadas */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
              <span>Calculando cuotas de {formatearMesEtiqueta(mesSeleccionado)}...</span>
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              No se pudo calcular el borrador de facturación mensual.
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 px-4 py-12 text-center dark:border-slate-800">
              <CalendarRange className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No hay cuotas mensuales que facturar en {formatearMesEtiqueta(mesSeleccionado)}
              </p>
              <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Aquí aparecen alumnos con suscripción mensual activa o asignados a grupos fijos con
                modalidad <strong>Cuota mensual</strong>.
              </p>
            </div>
          ) : (
            <ul
              className={cn(
                'space-y-2.5 transition-opacity',
                isFetching && 'opacity-65'
              )}
            >
              {items.map((item) => {
                const marcado = !item.yaFacturado && seleccionados.has(item.alumnoId);
                const importeStr =
                  importesEditados[item.alumnoId] ?? Number(item.importeSugerido ?? 0).toFixed(2);
                const importeVal = Number(importeStr);
                const importeInvalido =
                  marcado && (importeStr.trim() === '' || Number.isNaN(importeVal) || importeVal <= 0);

                return (
                  <li
                    key={item.alumnoId}
                    className={cn(
                      'rounded-xl border px-3.5 py-3 transition-colors',
                      item.yaFacturado
                        ? 'border-slate-200/70 bg-slate-50/70 opacity-75 dark:border-slate-800/70 dark:bg-slate-900/40'
                        : marcado
                          ? 'border-green-800/25 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-green-800/40 dark:bg-slate-900'
                          : 'border-slate-200/80 bg-white/60 opacity-80 dark:border-slate-800 dark:bg-slate-900/60'
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <input
                          type="checkbox"
                          checked={marcado}
                          disabled={item.yaFacturado || facturarMes.isPending}
                          onChange={() => toggleSeleccion(item.alumnoId)}
                          aria-label={`Incluir cuota de ${item.alumnoNombre}`}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-green-800 focus:ring-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <Avatar
                          nombre={item.alumnoNombre}
                          identificador={item.alumnoId}
                          size="sm"
                          className="mt-0.5 shrink-0"
                        />

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.alumnoNombre}
                            </p>
                            {item.yaFacturado && (
                              <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                                Ya facturado
                              </Badge>
                            )}
                            {item.origenCalculo === 'SUSCRIPCION_MENSUAL' && (
                              <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                                Suscripción
                              </Badge>
                            )}
                            {item.prorrateado && (
                              <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                                Prorrateado
                              </Badge>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {item.detalleGrupos}
                          </p>

                          {item.pagadorNombre && (
                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                              Se cargará a: {item.pagadorNombre}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Importe editable */}
                      <div className="flex shrink-0 items-center justify-end gap-1.5 pl-7 sm:pl-0">
                        <div className="relative w-28">
                          <Euro
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <Input
                            type="number"
                            step="0.01"
                            min={0.01}
                            value={importeStr}
                            disabled={item.yaFacturado || !marcado || facturarMes.isPending}
                            hasError={importeInvalido}
                            onChange={(e) =>
                              setImportesEditados((prev) => ({
                                ...prev,
                                [item.alumnoId]: e.target.value,
                              }))
                            }
                            aria-label={`Importe de ${item.alumnoNombre}`}
                            className="h-9 pl-7 pr-2 text-right text-sm font-semibold tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Pie con resumen y botón principal */}
        <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {resumenSeleccion.count}{' '}
              {resumenSeleccion.count === 1 ? 'alumno seleccionado' : 'alumnos seleccionados'}
            </span>
            <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
            <span className="font-display text-sm font-bold tabular-nums text-green-900 dark:text-green-400">
              {formateadorEuro.format(resumenSeleccion.total)}
            </span>
            {resumenSeleccion.hayImporteInvalido && (
              <p className="mt-0.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                Todos los alumnos seleccionados deben tener un importe mayor que 0 €.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={facturarMes.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              isLoading={facturarMes.isPending}
              disabled={
                resumenSeleccion.count === 0 ||
                resumenSeleccion.hayImporteInvalido ||
                isLoading
              }
              onClick={handleEmitir}
              className="min-w-[195px]"
            >
              <ReceiptText className="h-4 w-4" aria-hidden="true" />
              <span>
                Emitir {resumenSeleccion.count}{' '}
                {resumenSeleccion.count === 1 ? 'Cuota' : 'Cuotas'} (
                {formateadorEuro.format(resumenSeleccion.total)})
              </span>
            </Button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}

export default FacturarMesSheet;
