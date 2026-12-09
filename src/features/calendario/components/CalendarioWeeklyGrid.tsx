import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, CloudRain } from 'lucide-react';
import type { SesionClaseDto } from '@/features/calendario/hooks/useSesiones';
import {
  PIXELES_POR_MINUTO,
  calcularCarrilesSolapamiento,
  calcularPosicionY,
  calcularRangoHorario,
  convertirHoraAMinutos,
  generarHorasEje,
} from '@/features/agenda/utils/agendaLayout';
import {
  contarHuecosLibres,
  contarPlazasOcupadas,
  esAsistenciaActivaEnPista,
  esSesionCancelada,
  obtenerCapacidadSesion,
  obtenerTituloSesion,
} from '@/features/calendario/utils/calendarioMetrics';
import { TimeGridScrollIndicators } from '@/features/agenda/components/TimeGridScrollIndicators';
import { useTimeGridViewport } from '@/features/agenda/hooks/useTimeGridViewport';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

export interface CalendarioWeeklyGridProps {
  sesiones: SesionClaseDto[];
  diasSemana: string[];
  hoyIso: string;
  fechaActiva: string;
  onSelectSesion: (sesion: SesionClaseDto) => void;
  onSelectDia?: (fechaIso: string) => void;
  onCambiarSemana: (deltaDias: number) => void;
  onIrAHoy: () => void;
  coloresPorClub?: Map<number, string>;
}

const NOMBRES_DIAS = [
  { nombre: 'Lunes', corto: 'L' },
  { nombre: 'Martes', corto: 'M' },
  { nombre: 'Miércoles', corto: 'X' },
  { nombre: 'Jueves', corto: 'J' },
  { nombre: 'Viernes', corto: 'V' },
  { nombre: 'Sábado', corto: 'S' },
  { nombre: 'Domingo', corto: 'D' },
] as const;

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

const ALTURA_HORA_PX = 60 * PIXELES_POR_MINUTO;

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

function formatearRangoSemana(inicio: string, fin: string): string {
  const [anioIni, mesIni, diaIni] = inicio.split('-').map(Number);
  const [, mesFin, diaFin] = fin.split('-').map(Number);
  if (mesIni === mesFin) {
    return `${diaIni} – ${diaFin} ${NOMBRES_MESES[(mesIni || 1) - 1]} ${anioIni}`;
  }
  return `${diaIni} ${NOMBRES_MESES[(mesIni || 1) - 1]?.slice(0, 3)} – ${diaFin} ${NOMBRES_MESES[(mesFin || 1) - 1]?.slice(0, 3)} ${anioIni}`;
}

export function CalendarioWeeklyGrid({
  sesiones,
  diasSemana,
  hoyIso,
  fechaActiva,
  onSelectSesion,
  onSelectDia,
  onCambiarSemana,
  onIrAHoy,
  coloresPorClub,
}: CalendarioWeeklyGridProps) {
  const [fechaMovilActiva, setFechaMovilActiva] = useState<string>(fechaActiva);

  const fechaMovilValida = diasSemana.includes(fechaMovilActiva)
    ? fechaMovilActiva
    : diasSemana[0] ?? fechaActiva;

  const { horaMin, horaMax } = useMemo(() => calcularRangoHorario(sesiones), [sesiones]);
  const horasEje = useMemo(() => generarHorasEje(horaMin, horaMax), [horaMin, horaMax]);
  const franjasHoras = useMemo(() => horasEje.slice(0, -1), [horasEje]);

  const {
    scrollRef,
    headerRef,
    fueraDeVista,
    scrollHaciaArriba,
    scrollHaciaAbajo,
  } = useTimeGridViewport({ bloques: sesiones, horaMin });

  const alturaTotalPx = useMemo(
    () =>
      Math.max(
        ALTURA_HORA_PX,
        (convertirHoraAMinutos(horaMax) - convertirHoraAMinutos(horaMin)) * PIXELES_POR_MINUTO
      ),
    [horaMin, horaMax]
  );

  const datosPorFecha = useMemo(() => {
    const mapa = new Map<
      string,
      {
        sesionesDia: SesionClaseDto[];
        carriles: ReturnType<typeof calcularCarrilesSolapamiento<SesionClaseDto>>;
      }
    >();

    for (const fechaIso of diasSemana) {
      const sesionesDia = sesiones.filter((s) => s.fecha.slice(0, 10) === fechaIso);
      mapa.set(fechaIso, {
        sesionesDia,
        carriles: calcularCarrilesSolapamiento(sesionesDia),
      });
    }

    return mapa;
  }, [sesiones, diasSemana]);

  const semanaContieneHoy = diasSemana.includes(hoyIso);

  const renderBloqueSesion = (
    sesion: SesionClaseDto,
    laneCol: number,
    laneTotal: number
  ) => {
    const posicionY = calcularPosicionY(sesion.horaInicio, sesion.horaFin, horaMin);
    const anchoPct = 100 / Math.max(1, laneTotal);
    const izquierdaPct = laneCol * anchoPct;

    const capacidad = obtenerCapacidadSesion(sesion);
    const ocupadas = contarPlazasOcupadas(sesion);
    const huecos = contarHuecosLibres(sesion);
    const esCancelada = esSesionCancelada(sesion.estado);
    const esImpartida = sesion.estado === 'IMPARTIDA';
    const titulo = obtenerTituloSesion(sesion);
    const colorBanda = esCancelada ? '#DC2626' : coloresPorClub?.get(sesion.clubId) || '#166534';

    const asientos = Array.from({ length: capacidad }, (_, idx) => idx < ocupadas);
    const alumnosActivos = (sesion.asistencias ?? []).filter(esAsistenciaActivaEnPista);
    const resumenAlumnos =
      alumnosActivos.length > 0
        ? alumnosActivos.map((a) => `${a.posicionPista}. ${a.alumnoNombre}`).join(' · ')
        : 'Sin alumnos en pista';

    const tooltipContenido = (
      <div className="space-y-1 text-left">
        <p className="font-semibold text-white">{titulo}</p>
        <p className="text-[10px] tabular-nums text-slate-300">
          {formatearHora(sesion.horaInicio)} - {formatearHora(sesion.horaFin)} · {sesion.pistaNombre}{' '}
          · {ocupadas}/{capacidad} plazas
        </p>
        <p className="text-[10px] text-slate-300">{resumenAlumnos}</p>
      </div>
    );

    return (
      <Tooltip key={sesion.id} asChild content={tooltipContenido} contentClassName="max-w-[260px]">
        <button
          type="button"
          onClick={() => onSelectSesion(sesion)}
          style={{
            top: posicionY.top,
            height: posicionY.height,
            left: `calc(${izquierdaPct}% + 3px)`,
            width: `calc(${anchoPct}% - 6px)`,
          }}
          className={cn(
            'group absolute z-10 flex flex-col justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-all focus-visible:z-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
            esCancelada
              ? 'border-red-200 bg-red-50/80 opacity-80 hover:z-20 hover:shadow-md dark:border-red-900/70 dark:bg-red-950/40'
              : esImpartida
                ? 'border-green-800/25 bg-green-100/70 hover:z-20 hover:bg-green-100 hover:shadow-md dark:border-green-700/50 dark:bg-green-950/60'
                : huecos > 0
                  ? 'border-amber-300/90 bg-amber-50/60 hover:z-20 hover:border-amber-400 hover:shadow-md dark:border-amber-800/70 dark:bg-amber-950/35'
                  : 'border-green-800/15 bg-green-50/75 hover:z-20 hover:border-green-800/35 hover:bg-green-50 hover:shadow-md dark:border-green-800/40 dark:bg-green-950/45'
          )}
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1"
            style={{ backgroundColor: colorBanda }}
          />

          <div className="flex items-center justify-between gap-1 pl-1">
            <span
              className={cn(
                'truncate text-xs font-semibold leading-tight',
                esCancelada
                  ? 'text-red-900 line-through dark:text-red-200'
                  : 'text-slate-900 group-hover:text-green-900 dark:text-slate-100 dark:group-hover:text-green-300'
              )}
            >
              {titulo}
            </span>

            {esImpartida ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-green-800 dark:text-green-400" aria-hidden="true" />
            ) : esCancelada ? (
              <CloudRain className="h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            ) : (
              <span className="shrink-0 text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {formatearHora(sesion.horaInicio)}
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-1.5 pl-1 pt-1">
            <span className="truncate text-[11px] text-slate-600 dark:text-slate-300">
              {sesion.pistaNombre}
            </span>

            {!esCancelada && (
              <div className="flex shrink-0 items-center gap-1">
                <div className="flex items-center gap-0.5">
                  {asientos.map((ocupado, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={cn(
                        'h-2 w-2 rounded-full',
                        ocupado
                          ? 'bg-green-800 dark:bg-green-400'
                          : 'border border-dashed border-amber-500 bg-amber-50/70 dark:border-amber-400'
                      )}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                  {ocupadas}/{capacidad}
                </span>
              </div>
            )}
          </div>
        </button>
      </Tooltip>
    );
  };

  const renderColumnaDia = (fechaIso: string) => {
    const infoDia = datosPorFecha.get(fechaIso);
    const sesionesDia = infoDia?.sesionesDia ?? [];
    const esHoy = fechaIso === hoyIso;

    return (
      <div
        className={cn(
          'relative border-l border-slate-200/80 dark:border-slate-800',
          esHoy && 'bg-green-50/20 dark:bg-green-950/10'
        )}
        style={{ height: `${alturaTotalPx}px` }}
      >
        {franjasHoras.map((hora, index) => (
          <div
            key={hora}
            style={{ top: `${index * ALTURA_HORA_PX}px`, height: `${ALTURA_HORA_PX}px` }}
            className="pointer-events-none absolute inset-x-0 border-b border-slate-100 dark:border-slate-800/80"
          >
            <div className="h-1/2 border-b border-dashed border-slate-100/80 dark:border-slate-800/40" />
          </div>
        ))}

        {sesionesDia.map((sesion) => {
          const carril = infoDia?.carriles.get(sesion.id);
          return renderBloqueSesion(sesion, carril?.col ?? 0, carril?.totalCols ?? 1);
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
      {/* Navegación de semana */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onCambiarSemana(-7)}
            aria-label="Semana anterior"
            className="h-8 w-8 p-0 text-slate-600 dark:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            {diasSemana.length === 7
              ? formatearRangoSemana(diasSemana[0], diasSemana[6])
              : ''}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onCambiarSemana(7)}
            aria-label="Semana siguiente"
            className="h-8 w-8 p-0 text-slate-600 dark:text-slate-300"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <Button
          type="button"
          variant={semanaContieneHoy ? 'ghost' : 'outline'}
          size="sm"
          disabled={semanaContieneHoy}
          onClick={onIrAHoy}
          className="h-8 rounded-full px-3 text-xs font-semibold"
        >
          Hoy
        </Button>
      </div>

      {/* Selector rápido de día en móvil (< md) */}
      <div className="flex items-center justify-between gap-1 border-b border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/60 md:hidden">
        {diasSemana.map((fechaIso, idx) => {
          const count = datosPorFecha.get(fechaIso)?.sesionesDia.length ?? 0;
          const activo = fechaMovilValida === fechaIso;
          return (
            <button
              key={fechaIso}
              type="button"
              onClick={() => setFechaMovilActiva(fechaIso)}
              className={cn(
                'flex flex-1 flex-col items-center rounded-lg py-1.5 text-xs font-semibold transition-colors',
                activo
                  ? 'bg-green-800 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <span>{NOMBRES_DIAS[idx]?.corto}</span>
              <span
                className={cn(
                  'mt-0.5 text-[10px] tabular-nums',
                  activo ? 'text-green-100' : 'text-slate-400'
                )}
              >
                {Number(fechaIso.slice(8, 10))} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Vista móvil (1 día) */}
      <div className="grid grid-cols-[54px_1fr] md:hidden">
        <div
          className="relative bg-slate-50/50 dark:bg-slate-950/30"
          style={{ height: `${alturaTotalPx}px` }}
        >
          {renderEtiquetasEje('pr-2')}
        </div>
        {renderColumnaDia(fechaMovilValida)}
      </div>

      {/* Vista escritorio (7 días L-D reales con viewport fijo 7h + cabecera sticky) */}
      <div className="relative hidden md:block">
        <TimeGridScrollIndicators
          fueraDeVista={fueraDeVista}
          onScrollArriba={scrollHaciaArriba}
          onScrollAbajo={scrollHaciaAbajo}
          topOffsetClass="top-14"
        />

        <div ref={scrollRef} className="overflow-auto md:max-h-[630px]">
          <div className="min-w-[960px]">
            <div
              ref={headerRef}
              className="sticky top-0 z-20 grid grid-cols-[60px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-center py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Hora
              </div>
              {diasSemana.map((fechaIso, idx) => {
                const count = datosPorFecha.get(fechaIso)?.sesionesDia.length ?? 0;
                const esHoy = fechaIso === hoyIso;
                const numDia = Number(fechaIso.slice(8, 10));

                return (
                  <button
                    key={fechaIso}
                    type="button"
                    onClick={() => onSelectDia?.(fechaIso)}
                    className={cn(
                      'flex items-center justify-between border-l border-slate-200/80 px-3 py-3 text-left transition-colors hover:bg-white dark:border-slate-800 dark:hover:bg-slate-800/60',
                      esHoy && 'bg-green-50 dark:bg-green-950/50'
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'font-display text-xs font-semibold',
                          esHoy
                            ? 'text-green-900 dark:text-green-300'
                            : 'text-slate-800 dark:text-slate-100'
                        )}
                      >
                        {NOMBRES_DIAS[idx]?.nombre}
                      </span>
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold tabular-nums',
                          esHoy
                            ? 'bg-green-800 text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                      >
                        {numDia}
                      </span>
                    </div>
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
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))]">
              <div
                className="relative bg-slate-50/40 dark:bg-slate-950/20"
                style={{ height: `${alturaTotalPx}px` }}
              >
                {renderEtiquetasEje('pr-2.5')}
              </div>

              {diasSemana.map((fechaIso) => (
                <div key={fechaIso}>{renderColumnaDia(fechaIso)}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default CalendarioWeeklyGrid;
