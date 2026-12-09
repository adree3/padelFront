import { useMemo, useState } from 'react';
import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';
import {
  PIXELES_POR_MINUTO,
  calcularCarrilesSolapamiento,
  calcularRangoHorario,
  convertirHoraAMinutos,
  detectarConflictosDia,
  generarHorasEje,
  obtenerDiaSemanaActual,
} from '@/features/agenda/utils/agendaLayout';
import { GrupoTimeBlock } from '@/features/agenda/components/GrupoTimeBlock';
import { TimeGridScrollIndicators } from '@/features/agenda/components/TimeGridScrollIndicators';
import { useTimeGridViewport } from '@/features/agenda/hooks/useTimeGridViewport';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export interface AgendaWeeklyGridProps {
  grupos: GrupoHorarioDto[];
  onSelectGrupo: (grupo: GrupoHorarioDto) => void;
  coloresPorClub?: Map<number, string>;
}

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes', corto: 'L' },
  { id: 2, nombre: 'Martes', corto: 'M' },
  { id: 3, nombre: 'Miércoles', corto: 'X' },
  { id: 4, nombre: 'Jueves', corto: 'J' },
  { id: 5, nombre: 'Viernes', corto: 'V' },
  { id: 6, nombre: 'Sábado', corto: 'S' },
  { id: 7, nombre: 'Domingo', corto: 'D' },
] as const;

const ALTURA_HORA_PX = 60 * PIXELES_POR_MINUTO;

export function AgendaWeeklyGrid({
  grupos,
  onSelectGrupo,
  coloresPorClub,
}: AgendaWeeklyGridProps) {
  const [diaMovilActivo, setDiaMovilActivo] = useState<number>(() => obtenerDiaSemanaActual());

  const { horaMin, horaMax } = useMemo(() => calcularRangoHorario(grupos), [grupos]);
  const horasEje = useMemo(() => generarHorasEje(horaMin, horaMax), [horaMin, horaMax]);
  const franjasHoras = useMemo(() => horasEje.slice(0, -1), [horasEje]);

  const {
    scrollRef,
    headerRef,
    fueraDeVista,
    scrollHaciaArriba,
    scrollHaciaAbajo,
  } = useTimeGridViewport({ bloques: grupos, horaMin });

  const alturaTotalPx = useMemo(
    () =>
      Math.max(
        ALTURA_HORA_PX,
        (convertirHoraAMinutos(horaMax) - convertirHoraAMinutos(horaMin)) * PIXELES_POR_MINUTO
      ),
    [horaMin, horaMax]
  );

  const datosPorDia = useMemo(() => {
    const mapa = new Map<
      number,
      {
        gruposDia: GrupoHorarioDto[];
        carriles: ReturnType<typeof calcularCarrilesSolapamiento>;
        conflictos: ReturnType<typeof detectarConflictosDia>;
      }
    >();

    for (const dia of DIAS_SEMANA) {
      const gruposDia = grupos.filter((g) => g.diaSemana === dia.id);
      mapa.set(dia.id, {
        gruposDia,
        carriles: calcularCarrilesSolapamiento(gruposDia),
        conflictos: detectarConflictosDia(gruposDia),
      });
    }

    return mapa;
  }, [grupos]);

  const renderColumnaDia = (diaId: number) => {
    const infoDia = datosPorDia.get(diaId);
    const gruposDia = infoDia?.gruposDia ?? [];

    return (
      <div
        className="relative border-l border-slate-200/80 dark:border-slate-800"
        style={{ height: `${alturaTotalPx}px` }}
      >
        {/* Líneas guía horarias (cada hora + línea punteada de media hora) */}
        {franjasHoras.map((hora, index) => (
          <div
            key={hora}
            style={{ top: `${index * ALTURA_HORA_PX}px`, height: `${ALTURA_HORA_PX}px` }}
            className="pointer-events-none absolute inset-x-0 border-b border-slate-100 dark:border-slate-800/80"
          >
            <div className="h-1/2 border-b border-dashed border-slate-100/80 dark:border-slate-800/40" />
          </div>
        ))}

        {/* Bloques posicionados absolutamente */}
        {gruposDia.map((grupo) => {
          const carril = infoDia?.carriles.get(grupo.id);
          const tipoConflicto = infoDia?.conflictos.get(grupo.id) ?? null;

          return (
            <GrupoTimeBlock
              key={grupo.id}
              grupo={grupo}
              horaMin={horaMin}
              onClick={onSelectGrupo}
              colorClubHex={coloresPorClub?.get(grupo.clubId)}
              laneCol={carril?.col ?? 0}
              laneTotal={carril?.totalCols ?? 1}
              tipoConflicto={tipoConflicto}
            />
          );
        })}
      </div>
    );
  };

  const renderEtiquetasEje = (paddingClass: string) =>
    horasEje.map((hora, index) => {
      const esPrimera = index === 0;
      const esUltima = index === horasEje.length - 1;

      return (
        <div
          key={hora}
          style={{ top: `${index * ALTURA_HORA_PX}px` }}
          className={cn(
            'absolute inset-x-0 text-right text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500',
            paddingClass,
            esPrimera ? 'pt-1' : esUltima ? '-translate-y-full pb-1' : '-translate-y-2'
          )}
        >
          {hora}
        </div>
      );
    });

  return (
    <Card className="overflow-hidden hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Selector rápido de día solo en móvil (< md) */}
      <div className="flex items-center justify-between gap-1 border-b border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/60 md:hidden">
        {DIAS_SEMANA.map((dia) => {
          const count = datosPorDia.get(dia.id)?.gruposDia.length ?? 0;
          const activo = diaMovilActivo === dia.id;
          return (
            <button
              key={dia.id}
              type="button"
              onClick={() => setDiaMovilActivo(dia.id)}
              className={cn(
                'flex flex-1 flex-col items-center rounded-lg py-1.5 text-xs font-semibold transition-colors',
                activo
                  ? 'bg-green-800 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <span>{dia.corto}</span>
              <span
                className={cn(
                  'mt-0.5 text-[10px] tabular-nums',
                  activo ? 'text-green-100' : 'text-slate-400'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Vista móvil (1 día a ancho completo) */}
      <div className="grid grid-cols-[54px_1fr] md:hidden">
        <div
          className="relative bg-slate-50/50 dark:bg-slate-950/30"
          style={{ height: `${alturaTotalPx}px` }}
        >
          {renderEtiquetasEje('pr-2')}
        </div>
        {renderColumnaDia(diaMovilActivo)}
      </div>

      {/* Vista escritorio (7 días L-D en CSS Grid con viewport fijo 7h + cabecera sticky) */}
      <div className="relative hidden md:block">
        <TimeGridScrollIndicators
          fueraDeVista={fueraDeVista}
          onScrollArriba={scrollHaciaArriba}
          onScrollAbajo={scrollHaciaAbajo}
          topOffsetClass="top-14"
        />

        <div ref={scrollRef} className="overflow-auto md:max-h-[630px]">
          <div className="min-w-[960px]">
            {/* Cabecera fija de días */}
            <div
              ref={headerRef}
              className="sticky top-0 z-20 grid grid-cols-[60px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-center py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Hora
              </div>
              {DIAS_SEMANA.map((dia) => {
                const count = datosPorDia.get(dia.id)?.gruposDia.length ?? 0;
                return (
                  <div
                    key={dia.id}
                    className="flex items-center justify-between border-l border-slate-200/80 px-3 py-3 dark:border-slate-800"
                  >
                    <span className="font-display text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {dia.nombre}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                        count > 0
                          ? 'bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                      )}
                    >
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Cuerpo del Time-Grid */}
            <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))]">
              {/* Eje Y de horas */}
              <div
                className="relative bg-slate-50/40 dark:bg-slate-950/20"
                style={{ height: `${alturaTotalPx}px` }}
              >
                {renderEtiquetasEje('pr-2.5')}
              </div>

              {DIAS_SEMANA.map((dia) => (
                <div key={dia.id}>{renderColumnaDia(dia.id)}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default AgendaWeeklyGrid;
