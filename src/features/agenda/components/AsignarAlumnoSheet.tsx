import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Clock, Euro, MapPin, Tag } from 'lucide-react';
import {
  useActualizarAlumnoFijo,
  useAsignarAlumno,
  type ActualizarAlumnoFijoRequest,
  type AsignarAlumnoFijoRequest,
  type GrupoAlumnoFijoDto,
  type GrupoHorarioDto,
} from '@/features/agenda/hooks/useGrupos';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoSearchSelect } from '@/features/alumnos/components/AlumnoSearchSelect';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

function crearAsignarAlumnoSchema(capacidadMax: number) {
  return z.object({
    alumnoId: z
      .string()
      .min(1, 'Selecciona un alumno')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Alumno no válido'),
    posicionPista: z
      .string()
      .min(1, 'Selecciona una posición en pista')
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= capacidadMax,
        `La posición debe estar entre 1 y ${capacidadMax}`
      ),
    precioPersonalizado: z
      .string()
      .trim()
      .refine(
        (val) => val === '' || (!Number.isNaN(Number(val)) && Number(val) >= 0),
        'Introduce un importe válido (≥ 0)'
      )
      .optional()
      .or(z.literal('')),
    fechaInicio: z.string().min(1, 'La fecha de inicio es obligatoria'),
  });
}

function obtenerHoyIso(): string {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type AsignarAlumnoFormValues = {
  alumnoId: string;
  posicionPista: string;
  precioPersonalizado?: string;
  fechaInicio: string;
};

export interface AsignarAlumnoSheetProps {
  isOpen: boolean;
  onClose: () => void;
  grupo: GrupoHorarioDto | null;
  posicionInicial?: number | null;
  asignacionEditando?: GrupoAlumnoFijoDto | null;
  colorClubHex?: string | null;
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

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';
const sectionTitleClasses =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500';

export function AsignarAlumnoSheet({
  isOpen,
  onClose,
  grupo,
  posicionInicial = null,
  asignacionEditando = null,
  colorClubHex,
}: AsignarAlumnoSheetProps) {
  const esEdicion = Boolean(asignacionEditando);
  const [usarTarifaPersonalizada, setUsarTarifaPersonalizada] = useState(false);

  const asignarAlumno = useAsignarAlumno();
  const actualizarAlumnoFijo = useActualizarAlumnoFijo();
  const isSubmitting = asignarAlumno.isPending || actualizarAlumnoFijo.isPending;

  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const grupoId = grupo?.id ?? 0;
  const capacidadMax = Math.max(1, grupo?.capacidad ?? 4);
  const alumnosFijos = grupo?.alumnosFijos ?? [];

  const posicionesOcupadasPorOtros = useMemo(
    () =>
      alumnosFijos
        .filter((a) => !asignacionEditando || a.id !== asignacionEditando.id)
        .map((a) => a.posicionPista),
    [alumnosFijos, asignacionEditando]
  );

  const alumnosYaEnGrupoIds = useMemo(
    () => alumnosFijos.map((a) => a.alumnoId),
    [alumnosFijos]
  );

  const posiciones = useMemo(
    () => Array.from({ length: capacidadMax }, (_, indice) => indice + 1),
    [capacidadMax]
  );

  const posicionPorDefecto = useMemo(() => {
    if (asignacionEditando) {
      return String(asignacionEditando.posicionPista);
    }
    if (
      posicionInicial &&
      posicionInicial >= 1 &&
      posicionInicial <= capacidadMax &&
      !posicionesOcupadasPorOtros.includes(posicionInicial)
    ) {
      return String(posicionInicial);
    }
    const libre = posiciones.find((p) => !posicionesOcupadasPorOtros.includes(p));
    return String(libre ?? 1);
  }, [asignacionEditando, posicionInicial, capacidadMax, posiciones, posicionesOcupadasPorOtros]);

  const schema = useMemo(() => crearAsignarAlumnoSchema(capacidadMax), [capacidadMax]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AsignarAlumnoFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      alumnoId: asignacionEditando ? String(asignacionEditando.alumnoId) : '',
      posicionPista: posicionPorDefecto,
      precioPersonalizado:
        asignacionEditando?.precioPersonalizado !== null &&
        asignacionEditando?.precioPersonalizado !== undefined
          ? String(asignacionEditando.precioPersonalizado)
          : '',
      fechaInicio: asignacionEditando?.fechaInicio ?? obtenerHoyIso(),
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (asignacionEditando) {
      const tieneTarifa =
        asignacionEditando.precioPersonalizado !== null &&
        asignacionEditando.precioPersonalizado !== undefined;
      setUsarTarifaPersonalizada(tieneTarifa);
      reset({
        alumnoId: String(asignacionEditando.alumnoId),
        posicionPista: String(asignacionEditando.posicionPista),
        precioPersonalizado: tieneTarifa ? String(asignacionEditando.precioPersonalizado) : '',
        fechaInicio: asignacionEditando.fechaInicio ?? obtenerHoyIso(),
      });
      return;
    }

    setUsarTarifaPersonalizada(false);
    reset({
      alumnoId: '',
      posicionPista: posicionPorDefecto,
      precioPersonalizado: '',
      fechaInicio: obtenerHoyIso(),
    });
  }, [isOpen, grupoId, asignacionEditando, posicionPorDefecto, reset]);

  const alumnoIdActual = watch('alumnoId') ?? '';
  const posicionActual = watch('posicionPista') ?? posicionPorDefecto;

  const handleToggleTarifa = (activo: boolean) => {
    setUsarTarifaPersonalizada(activo);
    if (!activo) {
      setValue('precioPersonalizado', '', { shouldValidate: true });
    }
  };

  const onSubmit = (values: AsignarAlumnoFormValues) => {
    if (!grupo) return;

    const precioLimpio = usarTarifaPersonalizada ? values.precioPersonalizado?.trim() : '';
    const precioPersonalizadoFinal = precioLimpio ? Number(precioLimpio) : null;

    if (esEdicion && asignacionEditando) {
      const payloadEdicion: ActualizarAlumnoFijoRequest = {
        posicionPista: Number(values.posicionPista),
        precioPersonalizado: precioPersonalizadoFinal,
        fechaInicio: values.fechaInicio || null,
      };
      actualizarAlumnoFijo.mutate(
        {
          grupoId: grupo.id,
          asignacionId: asignacionEditando.id,
          data: payloadEdicion,
        },
        {
          onSuccess: () => {
            onClose();
          },
        }
      );
      return;
    }

    const payload: AsignarAlumnoFijoRequest = {
      alumnoId: Number(values.alumnoId),
      posicionPista: Number(values.posicionPista),
      precioPersonalizado: precioPersonalizadoFinal,
      fechaInicio: values.fechaInicio || null,
    };

    asignarAlumno.mutate(
      { grupoId: grupo.id, data: payload },
      {
        onSuccess: () => {
          reset();
          setUsarTarifaPersonalizada(false);
          onClose();
        },
      }
    );
  };

  const nombreDia = grupo ? NOMBRES_DIAS[grupo.diaSemana] ?? `Día ${grupo.diaSemana}` : '';
  const precioRefTexto = grupo ? formateadorEuro.format(Number(grupo.precioReferencia ?? 0)) : '';

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={esEdicion ? 'Editar Alumno en Grupo' : 'Añadir Alumno Fijo'}
      description={
        esEdicion
          ? 'Reubica al alumno en otra plaza libre o ajusta su tarifa personalizada.'
          : 'Busca un alumno del directorio y asígnalo a su posición semanal.'
      }
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Contexto del grupo */}
          {grupo && (
            <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: colorClubHex || '#166534' }}
              />
              <div className="flex items-center justify-between gap-2 pl-1">
                <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {grupo.nombreGrupo}
                </p>
                <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-green-950/60 dark:text-green-400">
                  {nombreDia}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  {grupo.horaInicio.slice(0, 5)} - {grupo.horaFin.slice(0, 5)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  {grupo.pistaNombre}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                  <Tag className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  Ref. {precioRefTexto}
                </span>
              </div>
            </div>
          )}

          {/* Bloque 1: Alumno (solo lectura en edición, buscador en alta) */}
          <div className="space-y-2">
            <p className={sectionTitleClasses}>
              {esEdicion ? '1. Alumno asignado' : '1. Seleccionar alumno'}
            </p>
            {esEdicion && asignacionEditando ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    nombre={asignacionEditando.alumnoNombre}
                    identificador={asignacionEditando.alumnoId}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {asignacionEditando.alumnoNombre}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Posición actual: #{asignacionEditando.posicionPista}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <Label>Alumno (busca por nombre, apellidos o DNI) *</Label>
                <AlumnoSearchSelect
                  alumnos={alumnos}
                  value={alumnoIdActual}
                  onChange={(id) => setValue('alumnoId', id, { shouldValidate: true })}
                  excluirIds={alumnosYaEnGrupoIds}
                  isLoading={cargandoAlumnos}
                  disabled={isSubmitting}
                  hasError={Boolean(errors.alumnoId)}
                />
                {errors.alumnoId && <p className={errorTextClasses}>{errors.alumnoId.message}</p>}
              </>
            )}
          </div>

          {/* Bloque 2: Posición en pista visual */}
          <div className="space-y-2 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <p className={sectionTitleClasses}>2. Posición en pista</p>
              <span className="text-[11px] text-slate-400">
                {capacidadMax - posicionesOcupadasPorOtros.length}{' '}
                {esEdicion ? 'disponibles' : 'libres'} de {capacidadMax}
              </span>
            </div>

            <div
              className={cn(
                'grid gap-2',
                capacidadMax <= 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-6'
              )}
              role="radiogroup"
              aria-label="Posición en pista"
            >
              {posiciones.map((pos) => {
                const ocupadaPorOtro = posicionesOcupadasPorOtros.includes(pos);
                const esPosicionActual = esEdicion && asignacionEditando?.posicionPista === pos;
                const activa = Number(posicionActual) === pos;

                return (
                  <button
                    key={pos}
                    type="button"
                    role="radio"
                    aria-checked={activa}
                    disabled={isSubmitting || ocupadaPorOtro}
                    onClick={() => setValue('posicionPista', String(pos), { shouldValidate: true })}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                      ocupadaPorOtro
                        ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 dark:border-slate-800/60 dark:bg-slate-900/40 dark:text-slate-600'
                        : activa
                          ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-green-800/40 hover:bg-green-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    )}
                  >
                    <span className="text-sm tabular-nums">{pos}</span>
                    <span
                      className={cn(
                        'mt-0.5 text-[10px] font-medium',
                        ocupadaPorOtro
                          ? 'text-slate-300 dark:text-slate-600'
                          : activa
                            ? 'text-green-100'
                            : 'text-slate-400'
                      )}
                    >
                      {ocupadaPorOtro ? 'Ocupada' : esPosicionActual ? 'Actual' : 'Libre'}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.posicionPista && (
              <p className={errorTextClasses}>{errors.posicionPista.message}</p>
            )}
          </div>

          {/* Bloque 3: Fecha de inicio en el grupo */}
          <div className="space-y-2 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className={sectionTitleClasses}>3. Incorporación al grupo</p>
            <div className="space-y-1.5">
              <Label htmlFor="asignar-fecha-inicio">Fecha de inicio *</Label>
              <div className="relative">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="asignar-fecha-inicio"
                  type="date"
                  className="pl-9 tabular-nums"
                  hasError={Boolean(errors.fechaInicio)}
                  disabled={isSubmitting}
                  {...register('fechaInicio')}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Determina el prorrateo si el alumno se incorpora a mitad de mes.
              </p>
              {errors.fechaInicio && (
                <p className={errorTextClasses}>{errors.fechaInicio.message}</p>
              )}
            </div>
          </div>

          {/* Bloque 4: Tarifa personalizada opcional */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Aplicar tarifa personalizada
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {usarTarifaPersonalizada
                    ? 'Sobrescribe el precio estándar solo para este alumno'
                    : `Usará el precio estándar del grupo (${precioRefTexto})`}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={usarTarifaPersonalizada}
                disabled={isSubmitting}
                onClick={() => handleToggleTarifa(!usarTarifaPersonalizada)}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                  usarTarifaPersonalizada ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                    usarTarifaPersonalizada ? 'translate-x-4' : 'translate-x-0.5'
                  )}
                />
              </button>
            </div>

            {usarTarifaPersonalizada && (
              <div className="mt-3.5 space-y-1.5 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
                <Label htmlFor="asignar-precio">Precio personalizado (€)</Label>
                <div className="relative">
                  <Euro
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="asignar-precio"
                    type="number"
                    step="0.01"
                    min={0}
                    placeholder={grupo ? String(grupo.precioReferencia) : '12.00'}
                    className="pl-9 tabular-nums"
                    hasError={Boolean(errors.precioPersonalizado)}
                    disabled={isSubmitting}
                    {...register('precioPersonalizado')}
                  />
                </div>
                {errors.precioPersonalizado && (
                  <p className={errorTextClasses}>{errors.precioPersonalizado.message}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            className="min-w-[145px]"
          >
            {isSubmitting
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Asignar Alumno'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default AsignarAlumnoSheet;
