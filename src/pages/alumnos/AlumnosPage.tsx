import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import {
  useAlumnos,
  useEliminarAlumno,
  type AlumnoDto,
  type ModalidadPago,
} from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoFormSheet } from '@/features/alumnos/components/AlumnoFormSheet';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const formateadorFecha = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const ETIQUETA_MODALIDAD: Record<ModalidadPago, string> = {
  POR_CLASE: 'Por clase',
  CUOTA_MENSUAL: 'Mensual',
  BONO: 'Bono',
};

function formatearFechaAlta(fecha?: string | null): string {
  if (!fecha) return '—';
  const parsed = new Date(fecha);
  return Number.isNaN(parsed.getTime()) ? '—' : formateadorFecha.format(parsed);
}

function obtenerSubtituloAlumno(alumno: AlumnoDto): string | null {
  if (alumno.email && alumno.apodo) {
    return `${alumno.apodo} · ${alumno.email}`;
  }
  return alumno.email ?? alumno.apodo ?? null;
}

export function AlumnosPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [alumnoEditando, setAlumnoEditando] = useState<AlumnoDto | null>(null);
  const [alumnoAEliminar, setAlumnoAEliminar] = useState<AlumnoDto | null>(null);

  const navigate = useNavigate();
  const { data: alumnos = [], isLoading, isError } = useAlumnos();
  const eliminarAlumno = useEliminarAlumno();

  const handleAbrirCrear = () => {
    setAlumnoEditando(null);
    setIsFormOpen(true);
  };

  const handleAbrirEditar = (alumno: AlumnoDto) => {
    setAlumnoEditando(alumno);
    setIsFormOpen(true);
  };

  const handleCerrarFormulario = () => {
    setIsFormOpen(false);
    setAlumnoEditando(null);
  };

  const handleConfirmarEliminar = () => {
    if (!alumnoAEliminar) return;
    eliminarAlumno.mutate(alumnoAEliminar.uuid, {
      onSuccess: () => setAlumnoAEliminar(null),
    });
  };

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Alumnos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Directorio de alumnos, contacto, nivel de juego, bolsa de recuperación y estado financiero
          </p>
        </div>

        <Button variant="primary" onClick={handleAbrirCrear}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo Alumno
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando alumnos...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar el listado de alumnos. Inténtalo de nuevo más tarde.
        </Card>
      ) : alumnos.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No hay alumnos registrados todavía
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pulsa «Nuevo Alumno» para dar de alta el primer perfil de tu escuela.
            </p>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                <TableHead>Alta</TableHead>
                <TableHead>Alumno</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Nivel / Modalidad</TableHead>
                <TableHead>Bolsa</TableHead>
                <TableHead>Finanzas</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alumnos.map((alumno) => {
                const subtitulo = obtenerSubtituloAlumno(alumno);
                const saldo = Number(alumno.saldoActual ?? 0);
                const tieneDeuda = saldo < 0;
                const clasesBolsa = alumno.clasesRecuperarDisponibles ?? 0;

                return (
                  <TableRow
                    key={alumno.uuid}
                    onClick={() => navigate(`/alumnos/${alumno.uuid}`)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="whitespace-nowrap text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {formatearFechaAlta(alumno.createdAt)}
                      </div>
                      <Tooltip content={`UUID: ${alumno.uuid}`}>
                        <span className="mt-1 inline-block rounded bg-slate-100/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {alumno.uuid.slice(0, 8)}
                        </span>
                      </Tooltip>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar
                          nombre={alumno.nombre}
                          apellidos={alumno.apellidos}
                          identificador={alumno.uuid}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-900 transition-colors group-hover:text-green-900 dark:text-slate-50 dark:group-hover:text-green-400">
                            {alumno.nombre} {alumno.apellidos}
                          </div>
                          {subtitulo && (
                            <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {subtitulo}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {alumno.telefono ? (
                        <a
                          href={`tel:${alumno.telefono}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 -ml-2 text-sm text-slate-700 transition-colors hover:bg-white hover:text-green-800 hover:ring-1 hover:ring-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-green-400 dark:hover:ring-slate-700"
                        >
                          <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span className="tabular-nums">{alumno.telefono}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {alumno.nivelJuego ? (
                          <Badge variant="secondary">Nivel {alumno.nivelJuego}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                        {alumno.modalidadPagoDefecto && (
                          <Badge variant="outline">
                            {ETIQUETA_MODALIDAD[alumno.modalidadPagoDefecto]}
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                          clasesBolsa > 0
                            ? 'bg-green-50 text-green-800 ring-1 ring-green-800/10 dark:bg-green-950/60 dark:text-green-400 dark:ring-green-800/30'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            clasesBolsa > 0 ? 'bg-green-700 dark:bg-green-400' : 'bg-slate-400'
                          )}
                        />
                        {clasesBolsa} {clasesBolsa === 1 ? 'clase' : 'clases'}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div
                        className={cn(
                          'font-semibold tabular-nums',
                          tieneDeuda
                            ? 'text-amber-600 dark:text-amber-500'
                            : 'text-slate-900 dark:text-slate-100'
                        )}
                      >
                        {formateadorEuro.format(saldo)}
                      </div>
                      <div
                        className={cn(
                          'mt-0.5 text-[11px] font-medium',
                          tieneDeuda
                            ? 'text-amber-600/90 dark:text-amber-500/90'
                            : 'text-slate-400 dark:text-slate-500'
                        )}
                      >
                        {tieneDeuda ? 'Saldo pendiente' : 'Al día'}
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div
                        className="inline-flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip content="Editar alumno">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAbrirEditar(alumno)}
                            aria-label={`Editar a ${alumno.nombre} ${alumno.apellidos}`}
                            className="h-8 w-8 p-0 text-slate-400 hover:bg-white hover:text-green-800 hover:shadow-sm hover:ring-1 hover:ring-slate-200 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-green-400 dark:hover:ring-slate-700"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </Tooltip>
                        <Tooltip content="Dar de baja">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setAlumnoAEliminar(alumno)}
                            aria-label={`Eliminar a ${alumno.nombre} ${alumno.apellidos}`}
                            className="h-8 w-8 p-0 text-red-500 transition-all hover:scale-110 hover:bg-red-50 hover:text-red-700 hover:shadow-sm hover:ring-1 hover:ring-red-200 active:scale-95 dark:text-red-400 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:hover:ring-red-800/60"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            <span>
              Mostrando <strong className="font-semibold text-slate-700 dark:text-slate-200">{alumnos.length}</strong>{' '}
              {alumnos.length === 1 ? 'alumno activo' : 'alumnos activos'}
            </span>
            <span className="hidden sm:inline">Haz clic en cualquier fila para ver la ficha completa</span>
          </div>
        </Card>
      )}

      <AlumnoFormSheet
        isOpen={isFormOpen}
        onClose={handleCerrarFormulario}
        alumno={alumnoEditando}
      />

      <ConfirmDialog
        isOpen={Boolean(alumnoAEliminar)}
        onClose={() => setAlumnoAEliminar(null)}
        onConfirm={handleConfirmarEliminar}
        variant="danger"
        title="¿Dar de baja al alumno?"
        description="Dejará de aparecer en el directorio activo, pero su historial de clases y pagos se conservará intacto."
        preview={
          alumnoAEliminar ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <Avatar
                nombre={alumnoAEliminar.nombre}
                apellidos={alumnoAEliminar.apellidos}
                identificador={alumnoAEliminar.uuid}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumnoAEliminar.nombre} {alumnoAEliminar.apellidos}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {alumnoAEliminar.email || alumnoAEliminar.telefono || alumnoAEliminar.uuid.slice(0, 8)}
                </p>
              </div>
            </div>
          ) : null
        }
        confirmLabel={eliminarAlumno.isPending ? 'Eliminando...' : 'Eliminar'}
        cancelLabel="Cancelar"
        isLoading={eliminarAlumno.isPending}
      />
    </div>
  );
}

export default AlumnosPage;
