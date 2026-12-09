import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Tag,
  UserPlus,
} from 'lucide-react';
import {
  useAnadirAsistenciaInvitado,
  useCrearSesionManual,
  type AsistenciaSesionDto,
  type CrearSesionClaseRequest,
  type SesionClaseDto,
} from '@/features/calendario/hooks/useSesiones';
import {
  LiquidacionPlazaSelector,
  type TipoLiquidacionPuntual,
} from '@/features/calendario/components/LiquidacionPlazaSelector';
import { convertirHoraAMinutos } from '@/features/agenda/utils/agendaLayout';
import { DURACIONES_RAPIDAS } from '@/features/agenda/components/GrupoFormControls';
import { usePistas } from '@/features/instalaciones/hooks/useInstalaciones';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoSearchSelect } from '@/features/alumnos/components/AlumnoSearchSelect';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

function sumarMinutosAHora(hora: string, minutosASumar: number): string {
  const total = Math.min(23 * 60 + 45, convertirHoraAMinutos(hora) + minutosASumar);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const claseSueltaSchema = z
  .object({
    titulo: z.string().trim().max(150, 'Máximo 150 caracteres').optional().or(z.literal('')),
    pistaId: z
      .string()
      .min(1, 'Selecciona una pista')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Pista no válida'),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha válida'),
    horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Indica una hora de inicio válida'),
    horaFin: z.string().regex(/^\d{2}:\d{2}$/, 'Indica una hora de fin válida'),
    capacidad: z
      .string()
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 6,
        'Capacidad entre 1 y 6'
      ),
    notas: z.string().trim().max(500, 'Máximo 500 caracteres').optional().or(z.literal('')),
  })
  .refine((data) => data.horaFin > data.horaInicio, {
    message: 'La hora de fin debe ser posterior a la de inicio',
    path: ['horaFin'],
  });

type ClaseSueltaFormValues = z.infer<typeof claseSueltaSchema>;

export interface NuevaClaseSueltaSheetProps {
  isOpen: boolean;
  onClose: () => void;
  fechaDefecto: string;
}

type PasoSheet = 'formulario' | 'creada' | 'asistentes';

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function NuevaClaseSueltaSheet({
  isOpen,
  onClose,
  fechaDefecto,
}: NuevaClaseSueltaSheetProps) {
  const [paso, setPaso] = useState<PasoSheet>('formulario');
  const [sesionCreada, setSesionCreada] = useState<SesionClaseDto | null>(null);
  const [invitadosAnadidos, setInvitadosAnadidos] = useState<AsistenciaSesionDto[]>([]);
  const [alumnoInvitadoId, setAlumnoInvitadoId] = useState('');
  const [posicionInvitado, setPosicionInvitado] = useState('1');
  const [tipoLiquidacionInvitado, setTipoLiquidacionInvitado] =
    useState<TipoLiquidacionPuntual>('CLASE_SUELTA');
  const [importeInvitado, setImporteInvitado] = useState('');

  const crearSesion = useCrearSesionManual();
  const anadirInvitado = useAnadirAsistenciaInvitado();
  const { data: pistas = [], isLoading: cargandoPistas } = usePistas();
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ClaseSueltaFormValues>({
    resolver: zodResolver(claseSueltaSchema),
    defaultValues: {
      titulo: '',
      pistaId: '',
      fecha: fechaDefecto,
      horaInicio: '18:00',
      horaFin: '19:00',
      capacidad: '4',
      notas: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setPaso('formulario');
    setSesionCreada(null);
    setInvitadosAnadidos([]);
    setAlumnoInvitadoId('');
    setPosicionInvitado('1');
    setTipoLiquidacionInvitado('CLASE_SUELTA');
    setImporteInvitado('');
    reset({
      titulo: '',
      pistaId: pistas.length === 1 ? String(pistas[0].id) : '',
      fecha: fechaDefecto,
      horaInicio: '18:00',
      horaFin: '19:00',
      capacidad: pistas.length === 1 ? String(Math.min(4, pistas[0].capacidadMaxima ?? 4)) : '4',
      notas: '',
    });
  }, [isOpen, fechaDefecto, pistas, reset]);

  const pistaIdActual = watch('pistaId') ?? '';
  const horaInicioActual = watch('horaInicio') ?? '18:00';
  const horaFinActual = watch('horaFin') ?? '19:00';
  const capacidadActual = watch('capacidad') ?? '4';

  const pistaSeleccionada = useMemo(
    () => pistas.find((p) => String(p.id) === pistaIdActual) ?? null,
    [pistas, pistaIdActual]
  );

  const maxCapacidadPista = Math.min(6, Math.max(1, pistaSeleccionada?.capacidadMaxima ?? 6));

  useEffect(() => {
    if (Number(capacidadActual) > maxCapacidadPista) {
      setValue('capacidad', String(maxCapacidadPista), { shouldValidate: true });
    }
  }, [capacidadActual, maxCapacidadPista, setValue]);

  const duracionActualMin = Math.max(
    0,
    convertirHoraAMinutos(horaFinActual) - convertirHoraAMinutos(horaInicioActual)
  );

  const capacidadSesionCreada = Math.max(1, sesionCreada?.capacidad ?? 4);
  const posicionesOcupadas = useMemo(
    () => invitadosAnadidos.map((a) => a.posicionPista),
    [invitadosAnadidos]
  );
  const posicionesLibres = useMemo(
    () =>
      Array.from({ length: capacidadSesionCreada }, (_, i) => i + 1).filter(
        (pos) => !posicionesOcupadas.includes(pos)
      ),
    [capacidadSesionCreada, posicionesOcupadas]
  );
  const alumnosYaAnadidosIds = useMemo(
    () => invitadosAnadidos.map((a) => a.alumnoId),
    [invitadosAnadidos]
  );

  useEffect(() => {
    if (posicionesLibres.length > 0 && !posicionesLibres.includes(Number(posicionInvitado))) {
      setPosicionInvitado(String(posicionesLibres[0]));
    }
  }, [posicionesLibres, posicionInvitado]);

  const onSubmitCrear = (values: ClaseSueltaFormValues) => {
    const payload: CrearSesionClaseRequest = {
      titulo: values.titulo?.trim() || null,
      pistaId: Number(values.pistaId),
      fecha: values.fecha,
      horaInicio: values.horaInicio,
      horaFin: values.horaFin,
      capacidad: Number(values.capacidad),
      notas: values.notas?.trim() || null,
    };

    crearSesion.mutate(payload, {
      onSuccess: (nuevaSesion) => {
        setSesionCreada(nuevaSesion);
        setInvitadosAnadidos([]);
        setPosicionInvitado('1');
        setPaso('creada');
      },
    });
  };

  const handleAnadirInvitado = () => {
    if (!sesionCreada || !alumnoInvitadoId || posicionesLibres.length === 0) return;

    const importeNum =
      tipoLiquidacionInvitado === 'INVITACION'
        ? 0
        : tipoLiquidacionInvitado === 'CLASE_SUELTA' &&
            importeInvitado.trim() !== '' &&
            !Number.isNaN(Number(importeInvitado))
          ? Number(importeInvitado)
          : 0;

    anadirInvitado.mutate(
      {
        sesionId: sesionCreada.id,
        data: {
          alumnoId: Number(alumnoInvitadoId),
          posicionPista: Number(posicionInvitado),
          tipoLiquidacion: tipoLiquidacionInvitado,
          importeDevengado: importeNum,
        },
      },
      {
        onSuccess: (asistencia) => {
          setInvitadosAnadidos((prev) => [...prev, asistencia]);
          setAlumnoInvitadoId('');
          setTipoLiquidacionInvitado('CLASE_SUELTA');
          setImporteInvitado('');
        },
      }
    );
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        paso === 'formulario'
          ? 'Nueva Clase Suelta'
          : paso === 'creada'
            ? 'Clase Suelta Creada'
            : 'Añadir Asistentes'
      }
      description={
        paso === 'formulario'
          ? 'Crea una clase particular, partido o sesión fuera de la agenda fija.'
          : paso === 'creada'
            ? 'La sesión ya aparece en tu calendario. ¿Quieres asignar alumnos ahora?'
            : 'Inscribe alumnos como invitados en las plazas disponibles de esta sesión.'
      }
      className="sm:max-w-lg"
    >
      {paso === 'formulario' && (
        <form
          onSubmit={handleSubmit(onSubmitCrear)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Título */}
            <div className="space-y-1.5">
              <Label htmlFor="suelta-titulo">Título (opcional)</Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="suelta-titulo"
                  placeholder="Ej. Particular Carlos · Saque o Partido 4.0"
                  className="pl-9"
                  hasError={Boolean(errors.titulo)}
                  disabled={crearSesion.isPending}
                  {...register('titulo')}
                />
              </div>
              {errors.titulo && <p className={errorTextClasses}>{errors.titulo.message}</p>}
            </div>

            {/* Pista + Capacidad en fila compacta */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="suelta-pista">Pista *</Label>
                <select
                  id="suelta-pista"
                  disabled={crearSesion.isPending || cargandoPistas}
                  className={cn(
                    selectClasses,
                    errors.pistaId && 'border-red-500 focus:ring-red-600'
                  )}
                  {...register('pistaId')}
                >
                  <option value="">
                    {cargandoPistas ? 'Cargando pistas...' : 'Selecciona una pista'}
                  </option>
                  {pistas.map((pista) => (
                    <option key={pista.id} value={pista.id}>
                      {pista.nombre}
                      {pista.clubNombre ? ` · ${pista.clubNombre}` : ''} (máx. {pista.capacidadMaxima ?? 4})
                    </option>
                  ))}
                </select>
                {errors.pistaId && <p className={errorTextClasses}>{errors.pistaId.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="suelta-capacidad">Capacidad *</Label>
                <select
                  id="suelta-capacidad"
                  disabled={crearSesion.isPending}
                  className={cn(
                    selectClasses,
                    errors.capacidad && 'border-red-500 focus:ring-red-600'
                  )}
                  {...register('capacidad')}
                >
                  {[1, 2, 3, 4, 5, 6].map((plazas) => (
                    <option key={plazas} value={plazas} disabled={plazas > maxCapacidadPista}>
                      {plazas} {plazas === 1 ? 'plaza' : 'plazas'}
                    </option>
                  ))}
                </select>
                {errors.capacidad && <p className={errorTextClasses}>{errors.capacidad.message}</p>}
              </div>
            </div>

            {/* Fecha + Duración rápida + Horas compactas */}
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="space-y-1.5">
                <Label htmlFor="suelta-fecha">Fecha *</Label>
                <Input
                  id="suelta-fecha"
                  type="date"
                  hasError={Boolean(errors.fecha)}
                  disabled={crearSesion.isPending}
                  {...register('fecha')}
                />
                {errors.fecha && <p className={errorTextClasses}>{errors.fecha.message}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Horario *</Label>
                  <div className="flex flex-wrap gap-1">
                    {DURACIONES_RAPIDAS.map(({ minutos, etiqueta }) => (
                      <button
                        key={minutos}
                        type="button"
                        disabled={crearSesion.isPending}
                        onClick={() =>
                          setValue('horaFin', sumarMinutosAHora(horaInicioActual, minutos), {
                            shouldValidate: true,
                          })
                        }
                        className={cn(
                          'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
                          duracionActualMin === minutos
                            ? 'bg-green-800 text-white'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                        )}
                      >
                        {etiqueta}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="relative">
                      <Clock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <Input
                        id="suelta-hora-inicio"
                        type="time"
                        className="pl-9 tabular-nums"
                        hasError={Boolean(errors.horaInicio)}
                        disabled={crearSesion.isPending}
                        {...register('horaInicio')}
                      />
                    </div>
                    {errors.horaInicio && (
                      <p className={errorTextClasses}>{errors.horaInicio.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="relative">
                      <Clock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <Input
                        id="suelta-hora-fin"
                        type="time"
                        className="pl-9 tabular-nums"
                        hasError={Boolean(errors.horaFin)}
                        disabled={crearSesion.isPending}
                        {...register('horaFin')}
                      />
                    </div>
                    {errors.horaFin && <p className={errorTextClasses}>{errors.horaFin.message}</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* Notas opcionales */}
            <div className="space-y-1.5">
              <Label htmlFor="suelta-notas">Notas (opcional)</Label>
              <Input
                id="suelta-notas"
                placeholder="Ej. Traer bolas nuevas o foco en bandeja"
                disabled={crearSesion.isPending}
                {...register('notas')}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={crearSesion.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={crearSesion.isPending}>
              {crearSesion.isPending ? 'Creando...' : 'Crear Clase Suelta'}
            </Button>
          </div>
        </form>
      )}

      {paso === 'creada' && sesionCreada && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-800 ring-1 ring-green-800/15 dark:bg-green-950/60 dark:text-green-400">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                {sesionCreada.titulo || 'Clase Suelta'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {sesionCreada.fecha} · {sesionCreada.horaInicio.slice(0, 5)} -{' '}
                {sesionCreada.horaFin.slice(0, 5)} · {sesionCreada.pistaNombre} ({sesionCreada.capacidad}{' '}
                {sesionCreada.capacidad === 1 ? 'plaza' : 'plazas'})
              </p>
            </div>

            <div className="mt-2 flex w-full max-w-xs flex-col gap-2.5">
              <Button
                type="button"
                variant="primary"
                onClick={() => setPaso('asistentes')}
                className="w-full gap-2"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Añadir Asistentes ahora
              </Button>
              <Button type="button" variant="outline" onClick={onClose} className="w-full">
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}

      {paso === 'asistentes' && sesionCreada && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Resumen sesión */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {sesionCreada.titulo || 'Clase Suelta'}
                </p>
                <Badge variant="default" className="shrink-0">
                  {invitadosAnadidos.length}/{capacidadSesionCreada} plazas
                </Badge>
              </div>
              <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  {sesionCreada.horaInicio.slice(0, 5)} - {sesionCreada.horaFin.slice(0, 5)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  {sesionCreada.pistaNombre}
                </span>
              </div>
            </div>

            {/* Formulario rápido de invitado */}
            {posicionesLibres.length > 0 ? (
              <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="space-y-1.5">
                  <Label>Alumno invitado *</Label>
                  <AlumnoSearchSelect
                    alumnos={alumnos}
                    value={alumnoInvitadoId}
                    onChange={setAlumnoInvitadoId}
                    excluirIds={alumnosYaAnadidosIds}
                    isLoading={cargandoAlumnos}
                    disabled={anadirInvitado.isPending}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-posicion">Posición</Label>
                  <select
                    id="inv-posicion"
                    value={posicionInvitado}
                    onChange={(e) => setPosicionInvitado(e.target.value)}
                    disabled={anadirInvitado.isPending}
                    className={selectClasses}
                  >
                    {posicionesLibres.map((pos) => (
                      <option key={pos} value={pos}>
                        Posición #{pos}
                      </option>
                    ))}
                  </select>
                </div>

                <LiquidacionPlazaSelector
                  alumnoId={alumnoInvitadoId ? Number(alumnoInvitadoId) : null}
                  tipoLiquidacion={tipoLiquidacionInvitado}
                  onChangeTipo={setTipoLiquidacionInvitado}
                  importe={importeInvitado}
                  onChangeImporte={setImporteInvitado}
                  disabled={anadirInvitado.isPending}
                  inputIdPrefix="suelta-inv"
                />

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={anadirInvitado.isPending}
                  disabled={!alumnoInvitadoId}
                  onClick={handleAnadirInvitado}
                  className="w-full gap-1.5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Añadir Invitado
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-green-200 bg-green-50/70 px-4 py-3 text-xs font-medium text-green-900 dark:border-green-800/50 dark:bg-green-950/30 dark:text-green-300">
                Todas las plazas de la clase suelta están cubiertas.
              </div>
            )}

            {/* Lista de invitados ya añadidos */}
            {invitadosAnadidos.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Asistentes añadidos ({invitadosAnadidos.length})
                </p>
                <ul className="space-y-2">
                  {invitadosAnadidos.map((asistencia) => (
                    <li
                      key={asistencia.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-semibold tabular-nums text-green-800 dark:bg-green-950/60 dark:text-green-400">
                          {asistencia.posicionPista}
                        </span>
                        <Avatar
                          nombre={asistencia.alumnoNombre}
                          identificador={asistencia.alumnoId}
                          size="sm"
                        />
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {asistencia.alumnoNombre}
                        </span>
                      </div>
                      <Badge
                        variant={
                          asistencia.tipoLiquidacion === 'BONO'
                            ? 'default'
                            : asistencia.tipoLiquidacion === 'INVITACION'
                              ? 'outline'
                              : 'secondary'
                        }
                      >
                        {asistencia.tipoLiquidacion === 'INVITACION'
                          ? 'Invit. 0 €'
                          : asistencia.tipoLiquidacion === 'BONO'
                            ? 'Bono'
                            : `${Number(asistencia.importeDevengado ?? 0).toFixed(2)} €`}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <Button type="button" variant="primary" onClick={onClose}>
              Listo
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

export default NuevaClaseSueltaSheet;
