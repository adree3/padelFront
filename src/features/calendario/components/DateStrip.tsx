import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MetricasCalendario } from '@/features/calendario/utils/calendarioMetrics';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface DateStripProps {
  fechaActiva: string;
  hoyIso: string;
  diasSemana: string[];
  kpisPorFecha: Map<string, MetricasCalendario>;
  kpisDiaActivo: MetricasCalendario;
  onSelectFecha: (fechaIso: string) => void;
  onCambiarSemana: (deltaDias: number) => void;
  onIrAHoy: () => void;
}

const LETRAS_DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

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

function formatearMesAnio(fechaIso: string): string {
  const [anioStr, mesStr] = fechaIso.split('-');
  const mesIdx = Number(mesStr) - 1;
  const nombreMes = NOMBRES_MESES[mesIdx] ?? '';
  return `${nombreMes} ${anioStr}`;
}

function obtenerNumeroDia(fechaIso: string): number {
  return Number(fechaIso.slice(8, 10));
}

export function DateStrip({
  fechaActiva,
  hoyIso,
  diasSemana,
  kpisPorFecha,
  kpisDiaActivo,
  onSelectFecha,
  onCambiarSemana,
  onIrAHoy,
}: DateStripProps) {
  const esHoy = fechaActiva === hoyIso;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-4 dark:border-slate-800 dark:bg-slate-900">
      {/* Cabecera de navegación semanal */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onCambiarSemana(-7)}
            aria-label="Semana anterior"
            className="h-9 w-9 p-0 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="font-display text-sm font-semibold capitalize text-slate-900 sm:text-base dark:text-slate-50">
            {formatearMesAnio(fechaActiva)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onCambiarSemana(7)}
            aria-label="Semana siguiente"
            className="h-9 w-9 p-0 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <Button
          type="button"
          variant={esHoy ? 'ghost' : 'outline'}
          size="sm"
          onClick={onIrAHoy}
          disabled={esHoy}
          className="h-8 rounded-full px-3 text-xs font-semibold"
        >
          Hoy
        </Button>
      </div>

      {/* Franja horizontal de 7 días (scrollable en pantallas estrechas, 7 columnas completas en móvil/desktop) */}
      <div
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 sm:grid sm:grid-cols-7 sm:gap-2"
        role="tablist"
        aria-label="Días de la semana"
      >
        {diasSemana.map((fechaIso, idx) => {
          const seleccionada = fechaIso === fechaActiva;
          const esDiaHoy = fechaIso === hoyIso;
          const kpis = kpisPorFecha.get(fechaIso);
          const tieneClases = (kpis?.totalSesiones ?? 0) > 0;
          const tieneCanceladas = (kpis?.canceladas ?? 0) > 0;
          const tieneHuecos = (kpis?.huecosLibres ?? 0) > 0;

          return (
            <button
              key={fechaIso}
              type="button"
              role="tab"
              aria-selected={seleccionada}
              onClick={() => onSelectFecha(fechaIso)}
              className={cn(
                'flex min-h-[60px] min-w-[48px] flex-1 flex-col items-center justify-center rounded-xl border px-2 py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 active:scale-[0.97]',
                seleccionada
                  ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                  : esDiaHoy
                    ? 'border-green-800/35 bg-green-50/75 text-green-950 hover:bg-green-50 dark:border-green-700/60 dark:bg-green-950/40 dark:text-green-200'
                    : 'border-slate-200/80 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <span
                className={cn(
                  'text-[11px] font-semibold uppercase tracking-wide',
                  seleccionada
                    ? 'text-green-100'
                    : esDiaHoy
                      ? 'text-green-800 dark:text-green-400'
                      : 'text-slate-400 dark:text-slate-500'
                )}
              >
                {LETRAS_DIAS[idx]}
              </span>

              <span className="mt-0.5 text-sm font-bold tabular-nums">
                {obtenerNumeroDia(fechaIso)}
              </span>

              {/* Micropuntos de estado del día */}
              <div className="mt-1 flex h-1.5 items-center justify-center gap-1" aria-hidden="true">
                {tieneClases && (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      seleccionada ? 'bg-white' : 'bg-green-600 dark:bg-green-400'
                    )}
                  />
                )}
                {tieneHuecos && (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      seleccionada ? 'bg-amber-300' : 'bg-amber-500'
                    )}
                  />
                )}
                {tieneCanceladas && (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      seleccionada ? 'bg-red-300' : 'bg-red-500'
                    )}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mini-HUD: resumen operativo en una sola línea */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
        {kpisDiaActivo.totalSesiones === 0 ? (
          <span className="text-slate-400 dark:text-slate-500">
            Sin sesiones programadas para este día
          </span>
        ) : (
          <>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {kpisDiaActivo.totalSesiones}{' '}
              {kpisDiaActivo.totalSesiones === 1 ? 'clase' : 'clases'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span className="tabular-nums text-green-800 dark:text-green-400">
              {kpisDiaActivo.impartidas}{' '}
              {kpisDiaActivo.impartidas === 1 ? 'impartida' : 'impartidas'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span
              className={cn(
                'tabular-nums',
                kpisDiaActivo.huecosLibres > 0
                  ? 'font-semibold text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              {kpisDiaActivo.huecosLibres}{' '}
              {kpisDiaActivo.huecosLibres === 1 ? 'hueco libre' : 'huecos libres'}
            </span>
            {kpisDiaActivo.canceladas > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span className="font-semibold tabular-nums text-red-600 dark:text-red-400">
                  {kpisDiaActivo.canceladas}{' '}
                  {kpisDiaActivo.canceladas === 1 ? 'cancelada' : 'canceladas'}
                </span>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DateStrip;
