import { AlertTriangle } from 'lucide-react';
import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';
import {
  calcularPosicionY,
  type TipoConflictoHorario,
} from '@/features/agenda/utils/agendaLayout';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

export interface GrupoTimeBlockProps {
  grupo: GrupoHorarioDto;
  horaMin: string;
  onClick: (grupo: GrupoHorarioDto) => void;
  colorClubHex?: string | null;
  laneCol?: number;
  laneTotal?: number;
  tipoConflicto?: TipoConflictoHorario | null;
}

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

export function GrupoTimeBlock({
  grupo,
  horaMin,
  onClick,
  colorClubHex,
  laneCol = 0,
  laneTotal = 1,
  tipoConflicto = null,
}: GrupoTimeBlockProps) {
  const posicionY = calcularPosicionY(grupo.horaInicio, grupo.horaFin, horaMin);

  const capacidad = Math.max(1, grupo.capacidad ?? 4);
  const alumnos = grupo.alumnosFijos ?? [];
  const ocupadas = alumnos.length;
  const asientos = Array.from({ length: capacidad }, (_, idx) => idx < ocupadas);

  const esConflictoPista = tipoConflicto === 'pista';
  const esAlertaMonitor = tipoConflicto === 'monitor';
  const colorBanda = esConflictoPista ? '#DC2626' : colorClubHex || '#166534';

  const anchoPct = 100 / Math.max(1, laneTotal);
  const izquierdaPct = laneCol * anchoPct;

  const resumenAlumnos =
    alumnos.length > 0
      ? alumnos.map((a) => `${a.posicionPista}. ${a.alumnoNombre}`).join(' · ')
      : 'Sin alumnos asignados';

  const tooltipContenido = (
    <div className="space-y-1 text-left">
      <p className="font-semibold text-white">{grupo.nombreGrupo}</p>
      <p className="text-[10px] text-slate-300 tabular-nums">
        {formatearHora(grupo.horaInicio)} - {formatearHora(grupo.horaFin)} · {grupo.pistaNombre} ·{' '}
        {ocupadas}/{capacidad} plazas
      </p>
      <p className="text-[10px] text-slate-300">{resumenAlumnos}</p>
    </div>
  );

  return (
    <Tooltip asChild content={tooltipContenido} contentClassName="max-w-[260px]">
      <button
        type="button"
        onClick={() => onClick(grupo)}
        style={{
          top: posicionY.top,
          height: posicionY.height,
          left: `calc(${izquierdaPct}% + 3px)`,
          width: `calc(${anchoPct}% - 6px)`,
        }}
        className={cn(
          'group absolute z-10 flex flex-col justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-all focus-visible:z-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
          esConflictoPista
            ? 'border-red-300 bg-red-50/90 hover:z-20 hover:border-red-400 hover:bg-red-50 hover:shadow-md dark:border-red-800/80 dark:bg-red-950/60'
            : 'border-green-800/15 bg-green-50/75 hover:z-20 hover:border-green-800/35 hover:bg-green-50 hover:shadow-md dark:border-green-800/40 dark:bg-green-950/45 dark:hover:bg-green-950/75'
        )}
      >
        {/* Banda izquierda de color del club */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1"
          style={{ backgroundColor: colorBanda }}
        />

        {/* Línea 1: Nombre del grupo + hora / icono conflicto */}
        <div className="flex items-center justify-between gap-1.5 pl-1">
          <span
            className={cn(
              'truncate text-xs font-semibold leading-tight',
              esConflictoPista
                ? 'text-red-900 dark:text-red-200'
                : 'text-slate-900 group-hover:text-green-900 dark:text-slate-100 dark:group-hover:text-green-300'
            )}
          >
            {grupo.nombreGrupo}
          </span>

          {esConflictoPista || esAlertaMonitor ? (
            <AlertTriangle
              aria-label={
                esConflictoPista ? 'Conflicto de pista solapada' : 'Solapamiento horario de monitor'
              }
              className={cn(
                'h-3.5 w-3.5 shrink-0',
                esConflictoPista ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
              )}
            />
          ) : (
            <span className="shrink-0 text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {formatearHora(grupo.horaInicio)}
            </span>
          )}
        </div>

        {/* Línea 2: Pista + Seat Dots */}
        <div className="mt-auto flex items-center justify-between gap-2 pl-1 pt-1">
          <span className="truncate text-[11px] text-slate-600 dark:text-slate-300">
            {grupo.pistaNombre}
          </span>

          <div className="flex shrink-0 items-center gap-1.5" aria-label={`${ocupadas} de ${capacidad} plazas ocupadas`}>
            <div className="flex items-center gap-0.5">
              {asientos.map((ocupado, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full transition-transform',
                    ocupado
                      ? 'bg-green-800 dark:bg-green-400'
                      : 'border border-dashed border-amber-500 bg-amber-50/70 dark:border-amber-400 dark:bg-amber-950/40'
                  )}
                />
              ))}
            </div>
            <span className="text-[10px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
              {ocupadas}/{capacidad}
            </span>
          </div>
        </div>
      </button>
    </Tooltip>
  );
}

export default GrupoTimeBlock;
