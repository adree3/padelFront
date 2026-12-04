import { useState } from 'react';
import { Clock, Eye, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  useEliminarAlumnoFijo,
  type GrupoAlumnoFijoDto,
  type GrupoHorarioDto,
} from '@/features/agenda/hooks/useGrupos';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tooltip } from '@/components/ui/Tooltip';

export interface AgendaCardsViewProps {
  grupos: GrupoHorarioDto[];
  onSelectGrupo: (grupo: GrupoHorarioDto) => void;
  onAsignarAlumno: (grupo: GrupoHorarioDto, posicion: number) => void;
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

function formatearDiaSemana(dia: number): string {
  return NOMBRES_DIAS[dia] ?? `Día ${dia}`;
}

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

export function AgendaCardsView({
  grupos,
  onSelectGrupo,
  onAsignarAlumno,
  onEditarAlumno,
}: AgendaCardsViewProps) {
  const [alumnoARetirar, setAlumnoARetirar] = useState<{
    grupo: GrupoHorarioDto;
    asignacion: GrupoAlumnoFijoDto;
  } | null>(null);

  const eliminarAlumnoFijo = useEliminarAlumnoFijo();

  const handleConfirmarRetirar = () => {
    if (!alumnoARetirar) return;
    eliminarAlumnoFijo.mutate(
      { grupoId: alumnoARetirar.grupo.id, asignacionId: alumnoARetirar.asignacion.id },
      { onSuccess: () => setAlumnoARetirar(null) }
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {grupos.map((grupo) => {
          const capacidad = Math.max(1, grupo.capacidad ?? 4);
          const alumnosPorPosicion = new Map<number, GrupoAlumnoFijoDto>(
            (grupo.alumnosFijos ?? []).map((alumno) => [alumno.posicionPista, alumno])
          );
          const posiciones = Array.from({ length: capacidad }, (_, indice) => indice + 1);
          const ocupadas = alumnosPorPosicion.size;

          return (
            <Card
              key={grupo.id}
              onClick={() => onSelectGrupo(grupo)}
              className="flex cursor-pointer flex-col justify-between transition-colors hover:border-green-800/35 dark:hover:border-green-700/60"
            >
              <div>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-lg leading-snug">{grupo.nombreGrupo}</CardTitle>
                    <Badge variant="default" className="shrink-0">
                      {formatearDiaSemana(grupo.diaSemana)}
                    </Badge>
                  </div>
                  <CardDescription className="flex items-center justify-between gap-2 font-medium text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                      <span className="tabular-nums">
                        {formatearHora(grupo.horaInicio)} - {formatearHora(grupo.horaFin)}
                      </span>
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                      {formateadorEuro.format(Number(grupo.precioReferencia ?? 0))}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                    <div className="flex min-w-0 items-center gap-1.5 font-medium">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-green-800 dark:text-green-400"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {grupo.pistaNombre}
                        {grupo.clubNombre ? ` · ${grupo.clubNombre}` : ''}
                      </span>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                      {ocupadas}/{capacidad}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      {posiciones.map((posicion) => {
                        const alumnoFijo = alumnosPorPosicion.get(posicion);

                        if (alumnoFijo) {
                          const tieneTarifaPersonal =
                            alumnoFijo.precioPersonalizado !== null &&
                            alumnoFijo.precioPersonalizado !== undefined;

                          return (
                            <li
                              key={posicion}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-50 text-[11px] font-semibold tabular-nums text-green-800 dark:bg-green-950/60 dark:text-green-400">
                                  {posicion}
                                </span>
                                <Avatar
                                  nombre={alumnoFijo.alumnoNombre}
                                  identificador={alumnoFijo.alumnoId}
                                  size="sm"
                                  className="h-7 w-7 text-[11px]"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                    {alumnoFijo.alumnoNombre}
                                  </p>
                                  {tieneTarifaPersonal && (
                                    <p className="text-[11px] font-semibold tabular-nums text-amber-600 dark:text-amber-500">
                                      {formateadorEuro.format(Number(alumnoFijo.precioPersonalizado))}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <Tooltip content="Editar alumno">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      onEditarAlumno(grupo, alumnoFijo);
                                    }}
                                    aria-label={`Editar a ${alumnoFijo.alumnoNombre} en posición ${posicion}`}
                                    className="h-7 w-7 p-0 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                  >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Button>
                                </Tooltip>
                                <Tooltip content="Retirar del grupo">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setAlumnoARetirar({ grupo, asignacion: alumnoFijo });
                                    }}
                                    aria-label={`Retirar a ${alumnoFijo.alumnoNombre} de posición ${posicion}`}
                                    className="h-7 w-7 p-0 text-red-500 transition-all hover:scale-110 hover:bg-red-50 hover:text-red-700 hover:ring-1 hover:ring-red-200 active:scale-95 dark:text-red-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Button>
                                </Tooltip>
                              </div>
                            </li>
                          );
                        }

                        return (
                          <li key={posicion}>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onAsignarAlumno(grupo, posicion);
                              }}
                              aria-label={`Añadir alumno en posición ${posicion}`}
                              className="group flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-green-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-800 dark:hover:bg-green-950/30"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold tabular-nums text-slate-500 group-hover:bg-green-100 group-hover:text-green-800 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-green-950/70 dark:group-hover:text-green-400">
                                  {posicion}
                                </span>
                                <span className="text-xs text-slate-400 group-hover:text-green-900 dark:text-slate-500 dark:group-hover:text-green-300">
                                  Posición libre
                                </span>
                              </div>

                              <Tooltip content={`Añadir alumno en posición ${posicion}`}>
                                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-green-800/20 bg-white text-green-800 transition-colors group-hover:border-green-800 group-hover:bg-green-800 group-hover:text-white dark:border-green-700/40 dark:bg-slate-900 dark:text-green-400 dark:group-hover:bg-green-700 dark:group-hover:text-white">
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                              </Tooltip>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </CardContent>
              </div>

              <CardFooter className="flex items-center justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectGrupo(grupo);
                  }}
                >
                  <Eye className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Ver detalle
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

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
                nombre={alumnoARetirar.asignacion.alumnoNombre}
                identificador={alumnoARetirar.asignacion.alumnoId}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumnoARetirar.asignacion.alumnoNombre}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  Posición {alumnoARetirar.asignacion.posicionPista} ·{' '}
                  {alumnoARetirar.grupo.nombreGrupo}
                </p>
              </div>
            </div>
          ) : null
        }
        confirmLabel={eliminarAlumnoFijo.isPending ? 'Retirando...' : 'Retirar'}
        cancelLabel="Cancelar"
        isLoading={eliminarAlumnoFijo.isPending}
      />
    </>
  );
}

export default AgendaCardsView;
