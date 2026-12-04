import { useState } from 'react';
import { CalendarDays, Clock, MapPin, Pencil, Plus, Trash2, TrendingUp, Users } from 'lucide-react';
import {
  useEliminarAlumnoFijo,
  useEliminarGrupo,
  type GrupoAlumnoFijoDto,
  type GrupoHorarioDto,
} from '@/features/agenda/hooks/useGrupos';
import {
  calcularIngresoSemanal,
  calcularLucroCesanteGrupo,
} from '@/features/agenda/utils/agendaMetrics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Sheet } from '@/components/ui/Sheet';
import { Tooltip } from '@/components/ui/Tooltip';

export interface GrupoDetailSheetProps {
  grupo: GrupoHorarioDto | null;
  colorClubHex?: string | null;
  onClose: () => void;
  onAsignarEnPosicion: (grupo: GrupoHorarioDto, posicion: number) => void;
  onEditarGrupo: (grupo: GrupoHorarioDto) => void;
  onEditarAlumno: (grupo: GrupoHorarioDto, asignacion: GrupoAlumnoFijoDto) => void;
}

const NOMBRES_DIAS: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

export function GrupoDetailSheet({
  grupo,
  colorClubHex,
  onClose,
  onAsignarEnPosicion,
  onEditarGrupo,
  onEditarAlumno,
}: GrupoDetailSheetProps) {
  const [alumnoARetirar, setAlumnoARetirar] = useState<GrupoAlumnoFijoDto | null>(null);
  const [confirmarEliminarGrupo, setConfirmarEliminarGrupo] = useState(false);

  const eliminarAlumnoFijo = useEliminarAlumnoFijo();
  const eliminarGrupo = useEliminarGrupo();

  if (!grupo) {
    return (
      <Sheet isOpen={false} onClose={onClose} title="Detalle del grupo">
        {null}
      </Sheet>
    );
  }

  const capacidad = Math.max(1, grupo.capacidad ?? 4);
  const alumnosPorPosicion = new Map<number, GrupoAlumnoFijoDto>(
    (grupo.alumnosFijos ?? []).map((alumno) => [alumno.posicionPista, alumno])
  );
  const posiciones = Array.from({ length: capacidad }, (_, indice) => indice + 1);
  const ocupadas = alumnosPorPosicion.size;
  const ocupacionPct = Math.round((ocupadas / capacidad) * 100);

  const ingresoSemanal = calcularIngresoSemanal(grupo);
  const lucroCesante = calcularLucroCesanteGrupo(grupo);
  const nombreDia = NOMBRES_DIAS[grupo.diaSemana] ?? `Día ${grupo.diaSemana}`;
  const colorBanda = colorClubHex || '#166534';

  const handleConfirmarRetirar = () => {
    if (!alumnoARetirar) return;
    eliminarAlumnoFijo.mutate(
      { grupoId: grupo.id, asignacionId: alumnoARetirar.id },
      { onSuccess: () => setAlumnoARetirar(null) }
    );
  };

  const handleConfirmarEliminarGrupo = () => {
    eliminarGrupo.mutate(grupo.id, {
      onSuccess: () => {
        setConfirmarEliminarGrupo(false);
        onClose();
      },
    });
  };

  return (
    <>
      <Sheet
        isOpen={Boolean(grupo)}
        onClose={onClose}
        title={grupo.nombreGrupo}
        description={`${nombreDia} · ${formatearHora(grupo.horaInicio)} - ${formatearHora(grupo.horaFin)}`}
        className="sm:max-w-lg"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Tarjeta resumen del grupo */}
            <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: colorBanda }}
              />
              <div className="space-y-2.5 pl-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{nombreDia}</Badge>
                  <Badge variant="secondary">
                    {grupo.modalidadCobro === 'PISTA_DIVIDIDA' ? 'Pista dividida' : 'Por alumno'}
                  </Badge>
                  <span className="ml-auto text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                    Ref. {formateadorEuro.format(Number(grupo.precioReferencia ?? 0))}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                    {grupo.pistaNombre}
                    {grupo.clubNombre ? ` · ${grupo.clubNombre}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    {formatearHora(grupo.horaInicio)} - {formatearHora(grupo.horaFin)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    Vigencia: {grupo.fechaInicioVigencia} → {grupo.fechaFinVigencia ?? 'Indefinida'}
                  </span>
                </div>
              </div>
            </div>

            {/* Métricas compactas */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Ingreso sem.</span>
                  <TrendingUp className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {formateadorEuro.format(ingresoSemanal)}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  MRR est.: {formateadorEuro.format(ingresoSemanal * 4)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Ocupación</span>
                  <Users className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {ocupadas}/{capacidad}
                  </p>
                  <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                    {ocupacionPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-green-800 transition-all dark:bg-green-500"
                    style={{ width: `${ocupacionPct}%` }}
                  />
                </div>
              </div>
            </div>

            {lucroCesante > 0 && (
              <div className="flex items-center justify-between rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
                <span>
                  {capacidad - ocupadas} {capacidad - ocupadas === 1 ? 'hueco libre' : 'huecos libres'} disponible
                  {capacidad - ocupadas === 1 ? '' : 's'}
                </span>
                <span className="font-semibold tabular-nums">
                  +{formateadorEuro.format(lucroCesante)}/sem potenciales
                </span>
              </div>
            )}

            {/* Plazas interactivas (Añadir o Eliminar directo en cada posición) */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Posiciones en pista
              </p>

              <div className="space-y-2">
                {posiciones.map((posicion) => {
                  const alumnoFijo = alumnosPorPosicion.get(posicion);

                  if (alumnoFijo) {
                    return (
                      <div
                        key={posicion}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-semibold tabular-nums text-green-800 dark:bg-green-950/60 dark:text-green-400">
                            {posicion}
                          </span>
                          <Avatar
                            nombre={alumnoFijo.alumnoNombre}
                            identificador={alumnoFijo.alumnoId}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {alumnoFijo.alumnoNombre}
                            </p>
                            <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                              {alumnoFijo.precioPersonalizado !== null &&
                              alumnoFijo.precioPersonalizado !== undefined ? (
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                  Tarifa personal: {formateadorEuro.format(Number(alumnoFijo.precioPersonalizado))}
                                </span>
                              ) : (
                                'Tarifa estándar del grupo'
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Tooltip content="Editar alumno">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditarAlumno(grupo, alumnoFijo)}
                              aria-label={`Editar a ${alumnoFijo.alumnoNombre} en la posición ${posicion}`}
                              className="h-8 w-8 p-0 text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </Tooltip>
                          <Tooltip content="Retirar del grupo">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setAlumnoARetirar(alumnoFijo)}
                              aria-label={`Retirar a ${alumnoFijo.alumnoNombre} de la posición ${posicion}`}
                              className="h-8 w-8 p-0 text-red-500 transition-all hover:scale-110 hover:bg-red-50 hover:text-red-700 hover:ring-1 hover:ring-red-200 active:scale-95 dark:text-red-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </Tooltip>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={posicion}
                      className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300/90 bg-slate-50/50 px-3.5 py-2.5 transition-colors hover:border-green-800/40 hover:bg-green-50/40 dark:border-slate-700 dark:bg-slate-950/30 dark:hover:border-green-700/60"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200/70 text-xs font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {posicion}
                        </span>
                        <span className="text-sm text-slate-400 dark:text-slate-500">
                          Plaza disponible
                        </span>
                      </div>

                      <Tooltip content={`Añadir alumno en posición ${posicion}`}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onAsignarEnPosicion(grupo, posicion)}
                          aria-label={`Añadir alumno en posición ${posicion}`}
                          className="h-8 w-8 border-green-800/25 bg-white p-0 text-green-800 hover:bg-green-800 hover:text-white dark:border-green-700/40 dark:bg-slate-900 dark:text-green-400 dark:hover:bg-green-700 dark:hover:text-white"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmarEliminarGrupo(true)}
              className="gap-1.5 text-red-600 transition-all hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/50 dark:hover:text-red-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Eliminar grupo
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditarGrupo(grupo)}
                className="gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Editar grupo
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      </Sheet>

      <ConfirmDialog
        isOpen={Boolean(alumnoARetirar)}
        onClose={() => setAlumnoARetirar(null)}
        onConfirm={handleConfirmarRetirar}
        variant="danger"
        title="¿Retirar alumno del grupo?"
        description="La posición quedará libre en la plantilla semanal para asignar otro alumno fijo."
        preview={
          alumnoARetirar ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <Avatar
                nombre={alumnoARetirar.alumnoNombre}
                identificador={alumnoARetirar.alumnoId}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumnoARetirar.alumnoNombre}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  Posición {alumnoARetirar.posicionPista} · {grupo.nombreGrupo}
                </p>
              </div>
            </div>
          ) : null
        }
        confirmLabel={eliminarAlumnoFijo.isPending ? 'Retirando...' : 'Retirar'}
        cancelLabel="Cancelar"
        isLoading={eliminarAlumnoFijo.isPending}
      />

      <ConfirmDialog
        isOpen={confirmarEliminarGrupo}
        onClose={() => setConfirmarEliminarGrupo(false)}
        onConfirm={handleConfirmarEliminarGrupo}
        variant="danger"
        title="¿Eliminar grupo horario?"
        description={
          ocupadas > 0
            ? `Se dará de baja este grupo y se liberarán sus ${ocupadas} ${ocupadas === 1 ? 'alumno asignado' : 'alumnos asignados'}. Las sesiones históricas pasadas se conservan.`
            : 'El grupo dejará de aparecer en la agenda fija semanal. Las sesiones históricas pasadas se conservan.'
        }
        preview={
          <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundColor: colorBanda }}
            />
            <div className="pl-1.5">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {grupo.nombreGrupo}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {nombreDia} · {formatearHora(grupo.horaInicio)} - {formatearHora(grupo.horaFin)} ·{' '}
                {grupo.pistaNombre}
              </p>
            </div>
          </div>
        }
        confirmLabel={eliminarGrupo.isPending ? 'Eliminando...' : 'Eliminar grupo'}
        cancelLabel="Cancelar"
        isLoading={eliminarGrupo.isPending}
      />
    </>
  );
}

export default GrupoDetailSheet;
