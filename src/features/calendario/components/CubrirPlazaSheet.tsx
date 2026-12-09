import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Clock, Loader2, MapPin, RefreshCw, Search, Sparkles, UserPlus } from 'lucide-react';
import {
  useAnadirAsistenciaInvitado,
  type SesionClaseDto,
} from '@/features/calendario/hooks/useSesiones';
import { obtenerTituloSesion } from '@/features/calendario/utils/calendarioMetrics';
import {
  LiquidacionPlazaSelector,
  type TipoLiquidacionPuntual,
} from '@/features/calendario/components/LiquidacionPlazaSelector';
import {
  useBolsasPendientesGlobal,
  useConsumirRecuperacionFifo,
  type BolsaRecuperacionDto,
} from '@/features/operativa/hooks/useOperativa';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoSearchSelect } from '@/features/alumnos/components/AlumnoSearchSelect';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

export interface CubrirPlazaSheetProps {
  isOpen: boolean;
  onClose: () => void;
  sesion: SesionClaseDto | null;
  posicionPista: number | null;
}

type TabCubrir = 'recuperacion' | 'puntual';

interface CandidatoRecuperacion {
  alumnoId: number;
  alumnoNombre: string;
  nivelJuego: string | null;
  totalPendientes: number;
  bolsaMasUrgente: BolsaRecuperacionDto;
  diasHastaCaducidad: number | null;
}

function calcularDiasHastaCaducidad(fechaIso: string | null): number | null {
  if (!fechaIso) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const objetivo = new Date(`${fechaIso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(objetivo.getTime())) return null;
  return Math.ceil((objetivo.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
}

function formatearFechaCorta(fechaIso: string): string {
  const partes = fechaIso.slice(0, 10).split('-');
  if (partes.length !== 3) return fechaIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

export function CubrirPlazaSheet({
  isOpen,
  onClose,
  sesion,
  posicionPista,
}: CubrirPlazaSheetProps) {
  const [tabActiva, setTabActiva] = useState<TabCubrir>('recuperacion');
  const [busqueda, setBusqueda] = useState('');
  const [alumnoAsignandoId, setAlumnoAsignandoId] = useState<number | null>(null);

  const [alumnoPuntualId, setAlumnoPuntualId] = useState('');
  const [tipoLiquidacion, setTipoLiquidacion] = useState<TipoLiquidacionPuntual>('CLASE_SUELTA');
  const [importePuntual, setImportePuntual] = useState('');

  const { data: bolsas = [], isLoading: cargandoBolsas } = useBolsasPendientesGlobal(isOpen);
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();
  const consumirFifo = useConsumirRecuperacionFifo();
  const anadirInvitado = useAnadirAsistenciaInvitado();

  useEffect(() => {
    if (!isOpen) return;
    setTabActiva('recuperacion');
    setBusqueda('');
    setAlumnoPuntualId('');
    setTipoLiquidacion('CLASE_SUELTA');
    setImportePuntual('');
  }, [isOpen, sesion?.id, posicionPista]);

  const nivelPorAlumnoId = useMemo(() => {
    const mapa = new Map<number, string | null>();
    for (const alumno of alumnos) {
      mapa.set(alumno.id, alumno.nivelJuego ?? null);
    }
    return mapa;
  }, [alumnos]);

  const alumnosYaEnSesionIds = useMemo(() => {
    const set = new Set<number>();
    for (const asistencia of sesion?.asistencias ?? []) {
      set.add(asistencia.alumnoId);
    }
    return set;
  }, [sesion]);

  const deshabilitadosEnSesion = useMemo(() => {
    const mapa: Record<number, string> = {};
    for (const asistencia of sesion?.asistencias ?? []) {
      const estadoTexto =
        asistencia.estadoAsistencia === 'FALTA_CON_AVISO'
          ? 'Falta con aviso'
          : asistencia.estadoAsistencia === 'FALTA_SIN_AVISO'
            ? 'Falta sin aviso'
            : asistencia.estadoAsistencia === 'ASISTIO'
              ? 'Asistió'
              : 'Confirmado';
      mapa[asistencia.alumnoId] = `Ya en esta sesión (${estadoTexto})`;
    }
    return mapa;
  }, [sesion]);

  const candidatos = useMemo<CandidatoRecuperacion[]>(() => {
    const agrupados = new Map<number, CandidatoRecuperacion>();

    for (const bolsa of bolsas) {
      if (alumnosYaEnSesionIds.has(bolsa.alumnoId)) continue;

      const existente = agrupados.get(bolsa.alumnoId);
      if (existente) {
        existente.totalPendientes += 1;
      } else {
        agrupados.set(bolsa.alumnoId, {
          alumnoId: bolsa.alumnoId,
          alumnoNombre: bolsa.alumnoNombre,
          nivelJuego: nivelPorAlumnoId.get(bolsa.alumnoId) ?? null,
          totalPendientes: 1,
          bolsaMasUrgente: bolsa,
          diasHastaCaducidad: calcularDiasHastaCaducidad(bolsa.fechaCaducidad),
        });
      }
    }

    return Array.from(agrupados.values());
  }, [bolsas, alumnosYaEnSesionIds, nivelPorAlumnoId]);

  const candidatosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return candidatos;
    return candidatos.filter(
      (c) =>
        c.alumnoNombre.toLowerCase().includes(termino) ||
        (c.nivelJuego && c.nivelJuego.toLowerCase().includes(termino))
    );
  }, [candidatos, busqueda]);

  const handleAsignarRecuperacion = (alumnoId: number) => {
    if (!sesion || !posicionPista) return;
    setAlumnoAsignandoId(alumnoId);
    consumirFifo.mutate(
      {
        alumnoId,
        sesionClaseDestinoId: sesion.id,
        posicionPista,
      },
      {
        onSuccess: () => {
          setBusqueda('');
          onClose();
        },
        onSettled: () => setAlumnoAsignandoId(null),
      }
    );
  };

  const handleAsignarPuntual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sesion || !posicionPista || !alumnoPuntualId) return;

    const importeNum =
      tipoLiquidacion === 'INVITACION'
        ? 0
        : tipoLiquidacion === 'CLASE_SUELTA' &&
            importePuntual.trim() !== '' &&
            !Number.isNaN(Number(importePuntual))
          ? Number(importePuntual)
          : 0;

    anadirInvitado.mutate(
      {
        sesionId: sesion.id,
        data: {
          alumnoId: Number(alumnoPuntualId),
          posicionPista,
          tipoLiquidacion,
          importeDevengado: importeNum,
        },
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  const busy = consumirFifo.isPending || anadirInvitado.isPending;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={posicionPista ? `Cubrir Plaza #${posicionPista}` : 'Cubrir Plaza'}
      description="Asigna un alumno con bolsa de recuperación (FIFO) o añade un invitado puntual."
      className="sm:max-w-lg"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Contexto de la sesión destino */}
          {sesion && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {obtenerTituloSesion(sesion)}
                </p>
                {posicionPista && (
                  <Badge variant="default" className="shrink-0">
                    Posición #{posicionPista}
                  </Badge>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  {formatearHora(sesion.horaInicio)} - {formatearHora(sesion.horaFin)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin
                    className="h-3.5 w-3.5 text-green-800 dark:text-green-400"
                    aria-hidden="true"
                  />
                  {sesion.pistaNombre}
                </span>
              </div>
            </div>
          )}

          {/* Pestañas: Con Recuperación | Invitado / Puntual */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              disabled={busy}
              onClick={() => setTabActiva('recuperacion')}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                tabActiva === 'recuperacion'
                  ? 'bg-white text-green-900 shadow-sm dark:bg-slate-900 dark:text-green-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Con Recuperación</span>
              {candidatos.length > 0 && (
                <span className="rounded-full bg-green-100 px-1.5 py-0.2 text-[10px] font-bold text-green-800 dark:bg-green-950/70 dark:text-green-400">
                  {candidatos.length}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setTabActiva('puntual')}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                tabActiva === 'puntual'
                  ? 'bg-white text-green-900 shadow-sm dark:bg-slate-900 dark:text-green-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Invitado / Puntual</span>
            </button>
          </div>

          {tabActiva === 'recuperacion' ? (
            <>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Filtrar alumno por nombre o nivel..."
                  className="pl-9"
                />
              </div>

              {cargandoBolsas ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
                  <span>Cargando bolsas pendientes...</span>
                </div>
              ) : candidatosFiltrados.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
                  <Sparkles className="h-6 w-6 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {candidatos.length === 0
                      ? 'No hay alumnos con recuperaciones pendientes disponibles'
                      : 'Ningún alumno coincide con el filtro'}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {candidatos.length === 0
                      ? 'Puedes usar la pestaña «Invitado / Puntual» para cubrir el hueco.'
                      : 'Prueba con otro nombre o borra la búsqueda.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Alumnos con bolsa pendiente ({candidatosFiltrados.length})
                  </p>

                  <ul className="space-y-2">
                    {candidatosFiltrados.map((candidato) => {
                      const esUrgente =
                        candidato.diasHastaCaducidad !== null && candidato.diasHastaCaducidad <= 7;
                      const asignandoEste =
                        alumnoAsignandoId === candidato.alumnoId && consumirFifo.isPending;

                      return (
                        <li
                          key={candidato.alumnoId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar
                              nombre={candidato.alumnoNombre}
                              identificador={candidato.alumnoId}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {candidato.alumnoNombre}
                                </p>
                                {candidato.nivelJuego && (
                                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                                    Nivel {candidato.nivelJuego}
                                  </Badge>
                                )}
                              </div>

                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                <span className="font-medium text-slate-500 dark:text-slate-400">
                                  {candidato.totalPendientes}{' '}
                                  {candidato.totalPendientes === 1 ? 'bolsa' : 'bolsas'}
                                </span>
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                  ·
                                </span>
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 font-semibold tabular-nums',
                                    candidato.bolsaMasUrgente.fechaCaducidad
                                      ? esUrgente
                                        ? 'text-red-600 dark:text-red-400'
                                        : 'text-amber-600 dark:text-amber-400'
                                      : 'text-slate-500 dark:text-slate-400'
                                  )}
                                >
                                  <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  {candidato.bolsaMasUrgente.fechaCaducidad
                                    ? `Caduca ${formatearFechaCorta(
                                        candidato.bolsaMasUrgente.fechaCaducidad
                                      )}`
                                    : 'Sin caducidad'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={asignandoEste}
                            disabled={busy}
                            onClick={() => handleAsignarRecuperacion(candidato.alumnoId)}
                            className="h-9 shrink-0 px-3.5 text-xs font-semibold"
                          >
                            {asignandoEste ? 'Asignando...' : 'Asignar'}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <form id="cubrir-puntual-form" onSubmit={handleAsignarPuntual} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Selecciona el alumno *</Label>
                <AlumnoSearchSelect
                  alumnos={alumnos}
                  value={alumnoPuntualId}
                  onChange={setAlumnoPuntualId}
                  deshabilitadosMotivo={deshabilitadosEnSesion}
                  isLoading={cargandoAlumnos}
                  disabled={busy}
                />
              </div>

              <LiquidacionPlazaSelector
                alumnoId={alumnoPuntualId ? Number(alumnoPuntualId) : null}
                tipoLiquidacion={tipoLiquidacion}
                onChangeTipo={setTipoLiquidacion}
                importe={importePuntual}
                onChangeImporte={setImportePuntual}
                disabled={busy}
                inputIdPrefix="cubrir-puntual"
              />
            </form>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            Cerrar
          </Button>
          {tabActiva === 'puntual' && (
            <Button
              type="submit"
              form="cubrir-puntual-form"
              variant="primary"
              isLoading={anadirInvitado.isPending}
              disabled={!alumnoPuntualId || busy}
            >
              Asignar Plaza #{posicionPista ?? ''}
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

export default CubrirPlazaSheet;
