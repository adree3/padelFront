import { useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Gift,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import {
  useFinalizarSesion,
  type AsistenciaSesionDto,
  type EstadoSesion,
  type SesionClaseDto,
  type TipoLiquidacionSesion,
} from '@/features/calendario/hooks/useSesiones';
import {
  useActualizarLiquidacionAsistencia,
  useMarcarAsistio,
  useMarcarFalta,
} from '@/features/operativa/hooks/useOperativa';
import { useAjustesEntrenador } from '@/features/ajustes/hooks/useAjustesEntrenador';
import {
  esAsistenciaActivaEnPista,
  esSesionCancelada,
  obtenerCapacidadSesion,
  obtenerTituloSesion,
} from '@/features/calendario/utils/calendarioMetrics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

export interface SesionCardProps {
  sesion: SesionClaseDto;
  colorClubHex?: string | null;
  onCubrirPlaza: (sesion: SesionClaseDto, posicion: number) => void;
}

const ETIQUETA_ESTADO_SESION: Record<EstadoSesion, string> = {
  PROGRAMADA: 'Programada',
  IMPARTIDA: 'Impartida',
  CANCELADA_LLUVIA: 'Lluvia',
  CANCELADA_PROFE: 'Cancelada',
  FESTIVO: 'Festivo',
};

const VARIANTE_ESTADO_SESION: Record<EstadoSesion, BadgeVariant> = {
  PROGRAMADA: 'warning',
  IMPARTIDA: 'success',
  CANCELADA_LLUVIA: 'destructive',
  CANCELADA_PROFE: 'destructive',
  FESTIVO: 'secondary',
};

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

function calcularHorasHastaSesion(fechaIso: string, horaInicio: string): number {
  const [anio, mes, dia] = fechaIso.slice(0, 10).split('-').map(Number);
  const [h, m] = horaInicio.slice(0, 5).split(':').map(Number);
  const inicio = new Date(anio || 1970, (mes || 1) - 1, dia || 1, h || 0, m || 0, 0, 0);
  return (inicio.getTime() - Date.now()) / (1000 * 60 * 60);
}

export function SesionCard({ sesion, colorClubHex, onCubrirPlaza }: SesionCardProps) {
  const [faltaInlineId, setFaltaInlineId] = useState<number | null>(null);
  const [revertirInvitacionId, setRevertirInvitacionId] = useState<number | null>(null);
  const [importeRevertir, setImporteRevertir] = useState<string>('');
  const [darBolsaFalta, setDarBolsaFalta] = useState<boolean>(true);
  const [enPlazoAviso, setEnPlazoAviso] = useState<boolean>(true);
  const [bajasAbiertas, setBajasAbiertas] = useState(false);
  const [asistenciaProcesandoId, setAsistenciaProcesandoId] = useState<number | null>(null);

  const { data: ajustes } = useAjustesEntrenador();
  const horasAntelacionFalta = ajustes?.horasAntelacionFalta ?? 24;

  const marcarAsistio = useMarcarAsistio();
  const marcarFalta = useMarcarFalta();
  const actualizarLiquidacion = useActualizarLiquidacionAsistencia();
  const finalizarSesion = useFinalizarSesion();

  const esProgramada = sesion.estado === 'PROGRAMADA';
  const esCancelada = esSesionCancelada(sesion.estado);
  const capacidad = obtenerCapacidadSesion(sesion);
  const titulo = obtenerTituloSesion(sesion);
  const colorBanda = esCancelada ? '#DC2626' : colorClubHex || '#166534';

  const asistencias = sesion.asistencias ?? [];
  const activasPorPosicion = new Map<number, AsistenciaSesionDto>();
  const bajas: AsistenciaSesionDto[] = [];

  for (const asistencia of asistencias) {
    if (esAsistenciaActivaEnPista(asistencia)) {
      activasPorPosicion.set(asistencia.posicionPista, asistencia);
    } else {
      bajas.push(asistencia);
    }
  }

  const posiciones = Array.from({ length: capacidad }, (_, idx) => idx + 1);
  const ocupadas = activasPorPosicion.size;
  const huecosLibres = esCancelada ? 0 : Math.max(0, capacidad - ocupadas);

  const handleMarcarAsistio = (asistenciaId: number) => {
    setAsistenciaProcesandoId(asistenciaId);
    marcarAsistio.mutate(asistenciaId, {
      onSettled: () => setAsistenciaProcesandoId(null),
    });
  };

  const handleAbrirFaltaInline = (asistencia: AsistenciaSesionDto) => {
    setRevertirInvitacionId(null);
    if (asistencia.tipoLiquidacion === 'INVITACION') {
      setEnPlazoAviso(true);
      setDarBolsaFalta(false);
      setFaltaInlineId(asistencia.id);
      return;
    }
    const horasRestantes = calcularHorasHastaSesion(sesion.fecha, sesion.horaInicio);
    const cumplePlazo = horasRestantes >= horasAntelacionFalta;
    setEnPlazoAviso(cumplePlazo);
    setDarBolsaFalta(cumplePlazo);
    setFaltaInlineId(asistencia.id);
  };

  const handleMarcarFalta = (asistencia: AsistenciaSesionDto, conAviso: boolean) => {
    setAsistenciaProcesandoId(asistencia.id);
    const generaDerecho = asistencia.tipoLiquidacion === 'INVITACION' ? false : darBolsaFalta;
    marcarFalta.mutate(
      {
        asistenciaId: asistencia.id,
        payload: {
          conAviso,
          generaDerechoRecuperacion: generaDerecho,
        },
      },
      {
        onSuccess: () => setFaltaInlineId(null),
        onSettled: () => setAsistenciaProcesandoId(null),
      }
    );
  };

  const handleMarcarInvitacion = (asistenciaId: number) => {
    setFaltaInlineId(null);
    setRevertirInvitacionId(null);
    setAsistenciaProcesandoId(asistenciaId);
    actualizarLiquidacion.mutate(
      {
        asistenciaId,
        payload: {
          tipoLiquidacion: 'INVITACION',
          importeDevengado: 0,
        },
      },
      {
        onSettled: () => setAsistenciaProcesandoId(null),
      }
    );
  };

  const handleAbrirRevertirInvitacion = (asistencia: AsistenciaSesionDto) => {
    setFaltaInlineId(null);
    if (revertirInvitacionId === asistencia.id) {
      setRevertirInvitacionId(null);
      return;
    }
    setImporteRevertir(
      asistencia.importeDevengado > 0 ? String(asistencia.importeDevengado) : ''
    );
    setRevertirInvitacionId(asistencia.id);
  };

  const handleRevertirLiquidacion = (
    asistenciaId: number,
    nuevoTipo: TipoLiquidacionSesion
  ) => {
    const importeNum =
      nuevoTipo === 'CLASE_SUELTA' &&
      importeRevertir.trim() !== '' &&
      !Number.isNaN(Number(importeRevertir))
        ? Number(importeRevertir)
        : undefined;

    setAsistenciaProcesandoId(asistenciaId);
    actualizarLiquidacion.mutate(
      {
        asistenciaId,
        payload: {
          tipoLiquidacion: nuevoTipo,
          ...(importeNum !== undefined ? { importeDevengado: importeNum } : {}),
        },
      },
      {
        onSuccess: () => setRevertirInvitacionId(null),
        onSettled: () => setAsistenciaProcesandoId(null),
      }
    );
  };

  const resumenBajas = bajas
    .map(
      (b) =>
        `${b.alumnoNombre.split(' ')[0]} (${
          b.estadoAsistencia === 'FALTA_CON_AVISO' ? 'Falta con aviso' : 'Sin aviso'
        })`
    )
    .join(', ');

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all',
        esCancelada && 'opacity-75',
        sesion.estado === 'IMPARTIDA' && 'border-green-800/20 dark:border-green-800/40'
      )}
    >
      {/* Banda lateral de color del club / estado */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: colorBanda }}
      />

      {/* Cabecera */}
      <div className="border-b border-slate-100 px-4 py-3.5 pl-5 dark:border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-50">
                <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                {formatearHora(sesion.horaInicio)} - {formatearHora(sesion.horaFin)}
              </span>
              {huecosLibres > 0 && esProgramada && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-950/40 dark:text-amber-400 dark:ring-amber-800/50">
                  {huecosLibres} {huecosLibres === 1 ? 'hueco' : 'huecos'}
                </span>
              )}
            </div>

            <h3
              className={cn(
                'mt-1 truncate font-display text-base font-semibold text-slate-900 dark:text-slate-50',
                esCancelada && 'line-through decoration-slate-400'
              )}
            >
              {titulo}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <MapPin
                  className="h-3.5 w-3.5 text-green-800 dark:text-green-400"
                  aria-hidden="true"
                />
                {sesion.pistaNombre}
                {sesion.clubNombre ? ` · ${sesion.clubNombre}` : ''}
              </span>
              <span className="font-semibold tabular-nums">
                {ocupadas}/{capacidad} en pista
              </span>
            </div>
          </div>

          <Badge variant={VARIANTE_ESTADO_SESION[sesion.estado]} className="shrink-0">
            {ETIQUETA_ESTADO_SESION[sesion.estado]}
          </Badge>
        </div>
      </div>

      {/* Cuerpo: Plazas 1..capacidad */}
      <div className="space-y-2 px-4 py-3.5 pl-5">
        {posiciones.map((posicion) => {
          const asistencia = activasPorPosicion.get(posicion);

          if (asistencia) {
            const yaAsistio = asistencia.estadoAsistencia === 'ASISTIO';
            const mostrandoFaltaInline = faltaInlineId === asistencia.id;
            const mostrandoRevertirInline = revertirInvitacionId === asistencia.id;
            const cargandoFila =
              asistenciaProcesandoId === asistencia.id &&
              (marcarAsistio.isPending ||
                marcarFalta.isPending ||
                actualizarLiquidacion.isPending);
            const esInvitacion = asistencia.tipoLiquidacion === 'INVITACION';
            const esBono = asistencia.tipoLiquidacion === 'BONO';
            const esBonoOClaseSuelta =
              asistencia.tipoLiquidacion === 'BONO' ||
              asistencia.tipoLiquidacion === 'CLASE_SUELTA' ||
              (!asistencia.tipoLiquidacion && asistencia.rolEnSesion === 'INVITADO');
            const puedeCambiarInvitacion =
              esProgramada && asistencia.rolEnSesion !== 'RECUPERACION';

            return (
              <div
                key={posicion}
                className={cn(
                  'rounded-xl border px-3 py-2.5 transition-colors',
                  yaAsistio
                    ? 'border-green-800/20 bg-green-50/45 dark:border-green-800/40 dark:bg-green-950/20'
                    : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
                )}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                        yaAsistio
                          ? 'bg-green-800 text-white dark:bg-green-700'
                          : 'bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400'
                      )}
                    >
                      {posicion}
                    </span>

                    <Avatar
                      nombre={asistencia.alumnoNombre}
                      identificador={asistencia.alumnoId}
                      size="sm"
                      className="h-8 w-8"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {asistencia.alumnoNombre}
                        </p>
                        {asistencia.rolEnSesion === 'RECUPERACION' && (
                          <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-400">
                            Recup.
                          </span>
                        )}
                        {esInvitacion && (
                          esProgramada ? (
                            <Tooltip content="Clic para revertir a liquidación normal">
                              <button
                                type="button"
                                disabled={cargandoFila}
                                onClick={() => handleAbrirRevertirInvitacion(asistencia)}
                                className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-sky-800 transition-colors hover:bg-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                              >
                                Invit. 0 €
                              </button>
                            </Tooltip>
                          ) : (
                            <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                              Invit. 0 €
                            </span>
                          )
                        )}
                        {esBono && (
                          <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Bono
                          </span>
                        )}
                        {asistencia.rolEnSesion === 'INVITADO' && !esInvitacion && !esBono && (
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Puntual
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {yaAsistio ? 'Asistencia confirmada' : 'Confirmado'}
                      </p>
                    </div>
                  </div>

                  {/* Controles táctiles rápidos para sesión PROGRAMADA */}
                  {esProgramada && !mostrandoFaltaInline && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      {puedeCambiarInvitacion && (
                        <Tooltip
                          content={
                            esInvitacion
                              ? 'Revertir Invitación (0 €)'
                              : 'Cambiar a Invitación (0 €)'
                          }
                        >
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={cargandoFila}
                            onClick={() =>
                              esInvitacion
                                ? handleAbrirRevertirInvitacion(asistencia)
                                : handleMarcarInvitacion(asistencia.id)
                            }
                            aria-label={
                              esInvitacion
                                ? `Revertir invitación de ${asistencia.alumnoNombre}`
                                : `Marcar como invitación 0 € a ${asistencia.alumnoNombre}`
                            }
                            className={cn(
                              'h-10 w-10 rounded-xl p-0',
                              esInvitacion
                                ? 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                                : 'border-slate-200 text-sky-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 dark:border-slate-700 dark:text-sky-400 dark:hover:bg-sky-950/40'
                            )}
                          >
                            <Gift className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </Tooltip>
                      )}

                      <Tooltip content={yaAsistio ? 'Ya asistió' : 'Marcar asistió'}>
                        <Button
                          type="button"
                          variant={yaAsistio ? 'primary' : 'outline'}
                          size="sm"
                          disabled={cargandoFila || yaAsistio}
                          onClick={() => handleMarcarAsistio(asistencia.id)}
                          aria-label={`Confirmar asistencia de ${asistencia.alumnoNombre}`}
                          className={cn(
                            'h-10 w-10 rounded-xl p-0',
                            yaAsistio
                              ? 'opacity-100'
                              : 'border-slate-200 text-slate-600 hover:border-green-800 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-green-950/40 dark:hover:text-green-400'
                          )}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Tooltip>

                      <Tooltip content="Marcar falta">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={cargandoFila}
                          onClick={() => handleAbrirFaltaInline(asistencia)}
                          aria-label={`Marcar falta a ${asistencia.alumnoNombre}`}
                          className="h-10 w-10 rounded-xl border-slate-200 p-0 text-red-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Tooltip>
                    </div>
                  )}

                  {!esProgramada && (
                    <Badge variant={yaAsistio ? 'success' : 'secondary'} className="shrink-0">
                      {yaAsistio ? 'Asistió' : 'Confirmado'}
                    </Badge>
                  )}
                </div>

                {/* Micro-interacción inline para revertir INVITACION a liquidación normal */}
                {esProgramada && esInvitacion && mostrandoRevertirInline && (
                  <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Cambiar liquidación de esta plaza:
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevertirInvitacionId(null)}
                        className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        Cancelar
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {asistencia.rolEnSesion === 'TITULAR' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={cargandoFila}
                          onClick={() =>
                            handleRevertirLiquidacion(asistencia.id, 'CUOTA_MENSUAL')
                          }
                          className="h-8 text-xs font-semibold"
                        >
                          Cuota mensual
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cargandoFila}
                        onClick={() => handleRevertirLiquidacion(asistencia.id, 'BONO')}
                        className="h-8 border-emerald-300 bg-emerald-50/70 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                      >
                        Bono
                      </Button>
                      <div className="flex flex-1 items-center gap-1.5">
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          placeholder="€"
                          value={importeRevertir}
                          onChange={(e) => setImporteRevertir(e.target.value)}
                          disabled={cargandoFila}
                          className="h-8 w-20 px-2 text-xs tabular-nums"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={cargandoFila}
                          onClick={() =>
                            handleRevertirLiquidacion(asistencia.id, 'CLASE_SUELTA')
                          }
                          className="h-8 flex-1 text-xs font-semibold"
                        >
                          Clase Suelta
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Micro-interacción inline al pulsar [✕] con override manual */}
                {esProgramada && mostrandoFaltaInline && (
                  <div className="mt-2.5 space-y-2.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {!esInvitacion && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950/50">
                        <label
                          htmlFor={`bolsa-override-${asistencia.id}`}
                          className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300"
                        >
                          <input
                            id={`bolsa-override-${asistencia.id}`}
                            type="checkbox"
                            checked={darBolsaFalta}
                            onChange={(e) => setDarBolsaFalta(e.target.checked)}
                            disabled={cargandoFila}
                            className="h-4 w-4 rounded border-slate-300 text-green-800 focus:ring-green-800"
                          />
                          <span>
                            {esBonoOClaseSuelta
                              ? 'No penalizar (mantener crédito / sin cargo)'
                              : 'Dar bolsa de recuperación'}
                          </span>
                        </label>
                        <span
                          className={cn(
                            'shrink-0 text-[10px] font-semibold',
                            enPlazoAviso
                              ? 'text-green-700 dark:text-green-400'
                              : 'text-amber-700 dark:text-amber-400'
                          )}
                        >
                          {enPlazoAviso
                            ? `En plazo (≥ ${horasAntelacionFalta}h)`
                            : `Fuera de plazo (< ${horasAntelacionFalta}h)`}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cargandoFila}
                        onClick={() => handleMarcarFalta(asistencia, true)}
                        className="h-9 flex-1 border-amber-300 bg-amber-50/80 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        Con aviso
                        {!esInvitacion &&
                          (darBolsaFalta
                            ? esBonoOClaseSuelta
                              ? ' (Sin cargo)'
                              : ' (+Bolsa)'
                            : ' (Penalizada)')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cargandoFila}
                        onClick={() => handleMarcarFalta(asistencia, false)}
                        className="h-9 flex-1 border-red-300 bg-red-50/80 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                      >
                        Sin aviso
                        {!esInvitacion &&
                          (darBolsaFalta
                            ? esBonoOClaseSuelta
                              ? ' (Sin cargo)'
                              : ' (+Bolsa)'
                            : '')}
                      </Button>
                      <Tooltip content="Cancelar">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={cargandoFila}
                          onClick={() => setFaltaInlineId(null)}
                          aria-label="Cancelar registro de falta"
                          className="h-9 w-9 shrink-0 p-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                )}
              </div>
            );
          }

          // Plaza libre
          return (
            <div
              key={posicion}
              className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-dashed border-amber-300/90 bg-amber-50/35 px-3 py-2 dark:border-amber-800/60 dark:bg-amber-950/15"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100/90 text-xs font-semibold tabular-nums text-amber-800 dark:bg-amber-950/70 dark:text-amber-400">
                  {posicion}
                </span>
                <span className="text-xs font-semibold text-amber-800 dark:text-amber-400">
                  Hueco libre
                </span>
              </div>

              {esProgramada && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onCubrirPlaza(sesion, posicion)}
                  className="h-9 shrink-0 gap-1 border-green-800/30 bg-white px-3 text-xs font-semibold text-green-800 hover:bg-green-800 hover:text-white dark:border-green-700/50 dark:bg-slate-900 dark:text-green-400 dark:hover:bg-green-700 dark:hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Cubrir
                </Button>
              )}
            </div>
          );
        })}

        {/* Sección colapsable de Bajas */}
        {bajas.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setBajasAbiertas((prev) => !prev)}
              aria-expanded={bajasAbiertas}
              className="flex w-full items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-left text-xs text-slate-600 transition-colors hover:bg-slate-100 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800/70"
            >
              <span className="truncate">
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Bajas en esta sesión ({bajas.length})
                </strong>
                {!bajasAbiertas && (
                  <span className="text-slate-500 dark:text-slate-400"> — {resumenBajas}</span>
                )}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                  bajasAbiertas && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>

            {bajasAbiertas && (
              <ul className="mt-1.5 space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-950/40">
                {bajas.map((baja) => {
                  const conAviso = baja.estadoAsistencia === 'FALTA_CON_AVISO';
                  return (
                    <li
                      key={baja.id}
                      className="flex items-center justify-between gap-2 px-1.5 py-1 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar
                          nombre={baja.alumnoNombre}
                          identificador={baja.alumnoId}
                          size="sm"
                          className="h-6 w-6 text-[10px]"
                        />
                        <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                          {baja.alumnoNombre}
                        </span>
                      </div>
                      <Badge variant={conAviso ? 'warning' : 'destructive'} className="shrink-0">
                        {conAviso ? 'Falta con aviso' : 'Sin aviso'}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Footer: Finalizar clase en 1 toque */}
      {esProgramada && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3 pl-5 dark:border-slate-800 dark:bg-slate-950/40">
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={finalizarSesion.isPending}
            onClick={() => finalizarSesion.mutate(sesion.id)}
            className="h-10 w-full gap-2 text-xs font-semibold sm:text-sm"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            {finalizarSesion.isPending ? 'Finalizando clase...' : 'Finalizar Clase (Impartida)'}
          </Button>
        </div>
      )}
    </Card>
  );
}

export default SesionCard;
