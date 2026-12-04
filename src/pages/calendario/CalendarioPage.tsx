import { useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  Loader2,
  MapPin,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  useSesiones,
  type EstadoAsistencia,
  type EstadoSesion,
  type RolEnSesion,
} from '@/features/calendario/hooks/useSesiones';
import { GenerarSesionesSheet } from '@/features/calendario/components/GenerarSesionesSheet';
import { MarcarFaltaSheet } from '@/features/operativa/components/MarcarFaltaSheet';
import { ConsumirRecuperacionSheet } from '@/features/operativa/components/ConsumirRecuperacionSheet';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

function obtenerFechaIsoDesplazada(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

const ETIQUETA_ESTADO_SESION: Record<EstadoSesion, string> = {
  PROGRAMADA: 'Programada',
  IMPARTIDA: 'Impartida',
  CANCELADA: 'Cancelada',
};

const VARIANTE_ESTADO_SESION: Record<EstadoSesion, BadgeVariant> = {
  PROGRAMADA: 'warning',
  IMPARTIDA: 'success',
  CANCELADA: 'destructive',
};

const ETIQUETA_ESTADO_ASISTENCIA: Record<EstadoAsistencia, string> = {
  CONFIRMADO: 'Confirmado',
  FALTA_CON_AVISO: 'Aviso',
  FALTA_SIN_AVISO: 'Falta',
};

const VARIANTE_ESTADO_ASISTENCIA: Record<EstadoAsistencia, BadgeVariant> = {
  CONFIRMADO: 'success',
  FALTA_CON_AVISO: 'warning',
  FALTA_SIN_AVISO: 'destructive',
};

const ETIQUETA_ROL: Record<RolEnSesion, string> = {
  TITULAR: 'TITULAR',
  RECUPERACION: 'RECUPERACION',
};

interface FaltaTarget {
  asistenciaId: number;
  alumnoNombre: string;
}

interface RecuperacionTarget {
  sesionDestinoId: number;
  posicionesOcupadas: number[];
}

export function CalendarioPage() {
  const [fechaInicio, setFechaInicio] = useState<string>(() => obtenerFechaIsoDesplazada(-7));
  const [fechaFin, setFechaFin] = useState<string>(() => obtenerFechaIsoDesplazada(14));
  const [isGenerarOpen, setIsGenerarOpen] = useState(false);
  const [faltaTarget, setFaltaTarget] = useState<FaltaTarget | null>(null);
  const [recuperacionTarget, setRecuperacionTarget] = useState<RecuperacionTarget | null>(null);

  const { data: sesiones = [], isLoading, isError } = useSesiones(fechaInicio, fechaFin);

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Calendario de Clases
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Sesiones programadas, control de pista y gestión de faltas y recuperaciones
          </p>
        </div>

        <Button variant="primary" onClick={() => setIsGenerarOpen(true)}>
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Generar desde Agenda
        </Button>
      </div>

      {/* Filtro de rango de fechas */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:max-w-lg">
          <div className="space-y-1.5">
            <Label htmlFor="filtro-fecha-inicio">Desde</Label>
            <Input
              id="filtro-fecha-inicio"
              type="date"
              value={fechaInicio}
              onChange={(event) => setFechaInicio(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filtro-fecha-fin">Hasta</Label>
            <Input
              id="filtro-fecha-fin"
              type="date"
              value={fechaFin}
              onChange={(event) => setFechaFin(event.target.value)}
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando sesiones de clase...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar el calendario de clases. Inténtalo de nuevo más tarde.
        </Card>
      ) : sesiones.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <CalendarDays className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p>
            No hay sesiones registradas en este rango de fechas. Pulsa «Generar desde Agenda» para
            crearlas.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {sesiones.map((sesion) => {
            const nombreGrupo =
              sesion.grupoHorarioId === null || !sesion.grupoHorarioNombre
                ? 'Clase Suelta'
                : sesion.grupoHorarioNombre;

            const asistenciasOrdenadas = [...(sesion.asistencias ?? [])].sort(
              (a, b) => a.posicionPista - b.posicionPista
            );

            const posicionesOcupadas = asistenciasOrdenadas
              .filter((asistencia) => asistencia.estadoAsistencia === 'CONFIRMADO')
              .map((asistencia) => asistencia.posicionPista);

            return (
              <Card key={sesion.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
                        <Clock
                          className="h-4 w-4 shrink-0 text-amber-600"
                          aria-hidden="true"
                        />
                        <span>
                          {sesion.fecha}, {formatearHora(sesion.horaInicio)} -{' '}
                          {formatearHora(sesion.horaFin)}
                        </span>
                      </CardTitle>

                      <Badge variant={VARIANTE_ESTADO_SESION[sesion.estado]} className="shrink-0">
                        {ETIQUETA_ESTADO_SESION[sesion.estado]}
                      </Badge>
                    </div>

                    <CardDescription className="pt-1 font-medium text-slate-900 dark:text-slate-100">
                      {nombreGrupo}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                      <div className="flex min-w-0 items-center gap-1.5 font-medium">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-green-800 dark:text-green-400"
                          aria-hidden="true"
                        />
                        <span className="truncate">{sesion.pistaNombre}</span>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {asistenciasOrdenadas.length}
                      </span>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-slate-200/80 dark:border-slate-800">
                      {asistenciasOrdenadas.length === 0 ? (
                        <div className="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                          Sin asistencias registradas
                        </div>
                      ) : (
                        <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
                          {asistenciasOrdenadas.map((asistencia) => (
                            <li
                              key={asistencia.id}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-semibold tabular-nums text-green-800 dark:bg-green-950/60 dark:text-green-400">
                                  {asistencia.posicionPista}
                                </span>
                                <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                                  {asistencia.alumnoNombre}
                                </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <Badge
                                  variant={
                                    asistencia.rolEnSesion === 'RECUPERACION'
                                      ? 'outline'
                                      : 'secondary'
                                  }
                                  className={cn(
                                    'px-1.5 py-0 text-[10px]',
                                    asistencia.rolEnSesion === 'RECUPERACION' &&
                                      'border-amber-300 text-amber-700 dark:border-amber-800 dark:text-amber-400'
                                  )}
                                >
                                  {ETIQUETA_ROL[asistencia.rolEnSesion]}
                                </Badge>

                                <Badge
                                  variant={VARIANTE_ESTADO_ASISTENCIA[asistencia.estadoAsistencia]}
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  {ETIQUETA_ESTADO_ASISTENCIA[asistencia.estadoAsistencia]}
                                </Badge>

                                {asistencia.estadoAsistencia === 'CONFIRMADO' && (
                                  <Tooltip content="Marcar falta">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      aria-label={`Marcar falta a ${asistencia.alumnoNombre}`}
                                      className="h-7 w-7 p-0 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                      onClick={() =>
                                        setFaltaTarget({
                                          asistenciaId: asistencia.id,
                                          alumnoNombre: asistencia.alumnoNombre,
                                        })
                                      }
                                    >
                                      <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                                    </Button>
                                  </Tooltip>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </CardContent>
                </div>

                {sesion.estado === 'PROGRAMADA' && (
                  <CardFooter className="border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() =>
                        setRecuperacionTarget({
                          sesionDestinoId: sesion.id,
                          posicionesOcupadas,
                        })
                      }
                    >
                      <UserPlus
                        className="h-4 w-4 text-amber-600 dark:text-amber-500"
                        aria-hidden="true"
                      />
                      Añadir Recuperación
                    </Button>
                  </CardFooter>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <GenerarSesionesSheet
        isOpen={isGenerarOpen}
        onClose={() => setIsGenerarOpen(false)}
        fechaInicioDefecto={obtenerFechaIsoDesplazada(0)}
        fechaFinDefecto={fechaFin}
      />

      <MarcarFaltaSheet
        isOpen={Boolean(faltaTarget)}
        onClose={() => setFaltaTarget(null)}
        asistenciaId={faltaTarget?.asistenciaId ?? 0}
        alumnoNombre={faltaTarget?.alumnoNombre ?? ''}
      />

      <ConsumirRecuperacionSheet
        isOpen={Boolean(recuperacionTarget)}
        onClose={() => setRecuperacionTarget(null)}
        sesionDestinoId={recuperacionTarget?.sesionDestinoId ?? 0}
        posicionesOcupadas={recuperacionTarget?.posicionesOcupadas ?? []}
      />
    </div>
  );
}

export default CalendarioPage;
