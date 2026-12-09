import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';
import {
  PIXELES_POR_MINUTO,
  agruparPorPistaYDia,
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

export interface AgendaCourtMatrixProps {
  grupos: GrupoHorarioDto[];
  pistas: PistaDto[];
  coloresPorClub?: Map<number, string>;
  onSelectGrupo: (grupo: GrupoHorarioDto) => void;
}

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes', corto: 'Lun' },
  { id: 2, nombre: 'Martes', corto: 'Mar' },
  { id: 3, nombre: 'Miércoles', corto: 'Mié' },
  { id: 4, nombre: 'Jueves', corto: 'Jue' },
  { id: 5, nombre: 'Viernes', corto: 'Vie' },
  { id: 6, nombre: 'Sábado', corto: 'Sáb' },
  { id: 7, nombre: 'Domingo', corto: 'Dom' },
] as const;

const ALTURA_HORA_PX = 60 * PIXELES_POR_MINUTO;

export function AgendaCourtMatrix({
  grupos,
  pistas,
  coloresPorClub,
  onSelectGrupo,
}: AgendaCourtMatrixProps) {
  const [diaSeleccionado, setDiaSeleccionado] = useState<number>(() => obtenerDiaSemanaActual());

  const { horaMin, horaMax } = useMemo(() => calcularRangoHorario(grupos), [grupos]);
  const horasEje = useMemo(() => generarHorasEje(horaMin, horaMax), [horaMin, horaMax]);
  const franjasHoras = useMemo(() => horasEje.slice(0, -1), [horasEje]);

  const alturaTotalPx = useMemo(
    () =>
      Math.max(
        ALTURA_HORA_PX,
        (convertirHoraAMinutos(horaMax) - convertirHoraAMinutos(horaMin)) * PIXELES_POR_MINUTO
      ),
    [horaMin, horaMax]
  );

  const conteoPorDia = useMemo(() => {
    const mapa = new Map<number, number>();
    for (const dia of DIAS_SEMANA) {
      mapa.set(dia.id, 0);
    }
    for (const grupo of grupos) {
      mapa.set(grupo.diaSemana, (mapa.get(grupo.diaSemana) ?? 0) + 1);
    }
    return mapa;
  }, [grupos]);

  const gruposDelDia = useMemo(
    () => grupos.filter((grupo) => grupo.diaSemana === diaSeleccionado),
    [grupos, diaSeleccionado]
  );

  const conflictosDelDia = useMemo(
    () => detectarConflictosDia(gruposDelDia),
    [gruposDelDia]
  );

  const gruposPorPista = useMemo(
    () => agruparPorPistaYDia(grupos, pistas, diaSeleccionado),
    [grupos, pistas, diaSeleccionado]
  );

  const {
    scrollRef,
    headerRef,
    fueraDeVista,
    scrollHaciaArriba,
    scrollHaciaAbajo,
  } = useTimeGridViewport({ bloques: gruposDelDia, horaMin });

  if (pistas.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        <MapPin className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
        <p>No hay pistas registradas para mostrar en la matriz de ocupación.</p>
      </Card>
    );
  }

  const gridTemplateColumns = `60px repeat(${pistas.length}, minmax(210px, 1fr))`;

  return (
    <Card className="overflow-hidden hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Selector horizontal de día de la semana */}
      <div
        role="tablist"
        aria-label="Seleccionar día de la semana"
        className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60"
      >
        {DIAS_SEMANA.map((dia) => {
          const activo = diaSeleccionado === dia.id;
          const totalDia = conteoPorDia.get(dia.id) ?? 0;

          return (
            <button
              key={dia.id}
              type="button"
              role="tab"
              aria-selected={activo}
              onClick={() => setDiaSeleccionado(dia.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                activo
                  ? 'bg-green-800 text-white shadow-sm dark:bg-green-700'
                  : 'border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
              )}
            >
              <span className="hidden sm:inline">{dia.nombre}</span>
              <span className="sm:hidden">{dia.corto}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                  activo
                    ? 'bg-green-700 text-white dark:bg-green-600'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                )}
              >
                {totalDia}
              </span>
            </button>
          );
        })}
      </div>

      {/* Matriz Pista × Hora (viewport fijo 7h en escritorio, scroll natural en móvil) */}
      <div className="relative">
        <TimeGridScrollIndicators
          fueraDeVista={fueraDeVista}
          onScrollArriba={scrollHaciaArriba}
          onScrollAbajo={scrollHaciaAbajo}
          topOffsetClass="top-[70px]"
        />

        <div ref={scrollRef} className="overflow-x-auto md:max-h-[630px] md:overflow-y-auto">
          <div style={{ minWidth: `${60 + pistas.length * 210}px` }}>
            {/* Cabecera de pistas sticky */}
            <div
              ref={headerRef}
              className="sticky top-0 z-20 grid border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
              style={{ gridTemplateColumns }}
            >
            <div className="flex items-center justify-center py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Hora
            </div>

            {pistas.map((pista) => {
              const gruposPista = gruposPorPista.get(pista.id) ?? [];
              const colorClub = coloresPorClub?.get(pista.clubId) ?? '#166534';
              const libreTodoElDia = gruposPista.length === 0;

              return (
                <div
                  key={pista.id}
                  className="relative flex items-center justify-between gap-2 border-l border-slate-200/80 px-3.5 py-3 dark:border-slate-800"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5"
                    style={{ backgroundColor: colorClub }}
                  />

                  <div className="min-w-0">
                    <p className="truncate font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {pista.nombre}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {pista.clubNombre} · {pista.esCubierta ? 'Cubierta' : 'Exterior'}
                    </p>
                  </div>

                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      libreTodoElDia
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/15 dark:bg-emerald-950/50 dark:text-emerald-400'
                        : 'bg-green-50 text-green-800 tabular-nums dark:bg-green-950/60 dark:text-green-400'
                    )}
                  >
                    {libreTodoElDia
                      ? 'Disponible'
                      : `${gruposPista.length} ${gruposPista.length === 1 ? 'clase' : 'clases'}`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Cuerpo de la matriz */}
          <div className="grid" style={{ gridTemplateColumns }}>
            {/* Eje Y de horas */}
            <div
              className="relative bg-slate-50/40 dark:bg-slate-950/20"
              style={{ height: `${alturaTotalPx}px` }}
            >
              {horasEje.map((hora, index) => {
                const esPrimera = index === 0;
                const esUltima = index === horasEje.length - 1;

                return (
                  <div
                    key={hora}
                    style={{ top: `${index * ALTURA_HORA_PX}px` }}
                    className={cn(
                      'absolute inset-x-0 pr-2.5 text-right text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500',
                      esPrimera ? 'pt-1' : esUltima ? '-translate-y-full pb-1' : '-translate-y-2'
                    )}
                  >
                    {hora}
                  </div>
                );
              })}
            </div>

            {/* Columnas por pista física */}
            {pistas.map((pista) => {
              const gruposPista = gruposPorPista.get(pista.id) ?? [];
              const carriles = calcularCarrilesSolapamiento(gruposPista);

              return (
                <div
                  key={pista.id}
                  className="relative border-l border-slate-200/80 dark:border-slate-800"
                  style={{ height: `${alturaTotalPx}px` }}
                >
                  {/* Líneas guía horarias */}
                  {franjasHoras.map((hora, index) => (
                    <div
                      key={hora}
                      style={{ top: `${index * ALTURA_HORA_PX}px`, height: `${ALTURA_HORA_PX}px` }}
                      className="pointer-events-none absolute inset-x-0 border-b border-slate-100 dark:border-slate-800/80"
                    >
                      <div className="h-1/2 border-b border-dashed border-slate-100/80 dark:border-slate-800/40" />
                    </div>
                  ))}

                  {/* Bloques de grupo en esta pista */}
                  {gruposPista.map((grupo) => {
                    const carril = carriles.get(grupo.id);
                    const tipoConflicto = conflictosDelDia.get(grupo.id) ?? null;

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
            })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default AgendaCourtMatrix;
