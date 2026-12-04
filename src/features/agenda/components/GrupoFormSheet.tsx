import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Clock, Euro, Tag } from 'lucide-react';
import {
  useActualizarGrupo,
  useCrearGrupo,
  useGrupos,
  type CrearGrupoHorarioRequest,
  type GrupoHorarioDto,
  type ModalidadCobro,
} from '@/features/agenda/hooks/useGrupos';
import { convertirHoraAMinutos } from '@/features/agenda/utils/agendaLayout';
import { useClubes, usePistas } from '@/features/instalaciones/hooks/useInstalaciones';
import {
  CapacidadSelector,
  DIAS_SEMANA_OPCIONES,
  DURACIONES_RAPIDAS,
  DiaSemanaSelector,
  ModalidadCobroSelector,
  PistaSelector,
  VigenciaSection,
} from '@/features/agenda/components/GrupoFormControls';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

function obtenerFechaHoyIso(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function sumarMinutosAHora(hora: string, minutosASumar: number): string {
  const total = Math.min(23 * 60 + 45, convertirHoraAMinutos(hora) + minutosASumar);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const grupoSchema = z
  .object({
    nombreGrupo: z
      .string()
      .trim()
      .min(1, 'El nombre del grupo es obligatorio')
      .max(150, 'Máximo 150 caracteres'),
    pistaId: z
      .string()
      .min(1, 'Selecciona una pista')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Pista no válida'),
    diaSemana: z
      .string()
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 7,
        'Selecciona un día válido'
      ),
    horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Indica una hora de inicio válida'),
    horaFin: z.string().regex(/^\d{2}:\d{2}$/, 'Indica una hora de fin válida'),
    capacidad: z
      .string()
      .trim()
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 6,
        'La capacidad debe estar entre 1 y 6 jugadores'
      ),
    modalidadCobro: z.enum(['POR_ALUMNO', 'PISTA_DIVIDIDA']),
    precioReferencia: z
      .string()
      .trim()
      .min(1, 'El precio de referencia es obligatorio')
      .refine(
        (val) => !Number.isNaN(Number(val)) && Number(val) >= 0,
        'Introduce un importe válido (≥ 0)'
      ),
    fechaInicioVigencia: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Indica una fecha de inicio válida'),
    fechaFinVigencia: z
      .string()
      .refine((val) => val === '' || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Fecha no válida')
      .optional()
      .or(z.literal('')),
  })
  .refine((data) => data.horaFin > data.horaInicio, {
    message: 'La hora de fin debe ser posterior a la hora de inicio',
    path: ['horaFin'],
  })
  .refine(
    (data) =>
      !data.fechaFinVigencia || data.fechaFinVigencia >= data.fechaInicioVigencia,
    {
      message: 'La fecha de fin no puede ser anterior a la fecha de inicio',
      path: ['fechaFinVigencia'],
    }
  );

type GrupoFormValues = z.infer<typeof grupoSchema>;

export interface GrupoFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  grupo?: GrupoHorarioDto | null;
}

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';
const sectionTitleClasses =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500';

function detectarConflictoConExistentes(
  grupos: GrupoHorarioDto[],
  diaSemana: number,
  horaInicio: string,
  horaFin: string,
  fechaInicio: string,
  fechaFin: string,
  grupoIdAExcluir?: number | null
): GrupoHorarioDto | null {
  const ini = convertirHoraAMinutos(horaInicio);
  const fin = convertirHoraAMinutos(horaFin);
  if (fin <= ini) return null;

  const vigFinNuevo = fechaFin || '9999-12-31';

  return (
    grupos.find((existente) => {
      if (grupoIdAExcluir != null && existente.id === grupoIdAExcluir) return false;
      if (existente.diaSemana !== diaSemana) return false;
      const iniEx = convertirHoraAMinutos(existente.horaInicio);
      const finEx = convertirHoraAMinutos(existente.horaFin);
      if (!(iniEx < fin && ini < finEx)) return false;

      const vigIniEx = existente.fechaInicioVigencia?.slice(0, 10) ?? '0000-01-01';
      const vigFinEx = existente.fechaFinVigencia
        ? existente.fechaFinVigencia.slice(0, 10)
        : '9999-12-31';
      return vigIniEx <= vigFinNuevo && fechaInicio <= vigFinEx;
    }) ?? null
  );
}

function crearValoresIniciales(grupo?: GrupoHorarioDto | null): GrupoFormValues {
  if (!grupo) {
    return {
      nombreGrupo: '',
      pistaId: '',
      diaSemana: '1',
      horaInicio: '18:00',
      horaFin: '19:00',
      capacidad: '4',
      modalidadCobro: 'POR_ALUMNO',
      precioReferencia: '',
      fechaInicioVigencia: obtenerFechaHoyIso(),
      fechaFinVigencia: '',
    };
  }
  return {
    nombreGrupo: grupo.nombreGrupo ?? '',
    pistaId: String(grupo.pistaId),
    diaSemana: String(grupo.diaSemana),
    horaInicio: grupo.horaInicio.slice(0, 5),
    horaFin: grupo.horaFin.slice(0, 5),
    capacidad: String(grupo.capacidad ?? 4),
    modalidadCobro: grupo.modalidadCobro,
    precioReferencia: String(grupo.precioReferencia ?? ''),
    fechaInicioVigencia: grupo.fechaInicioVigencia.slice(0, 10),
    fechaFinVigencia: grupo.fechaFinVigencia ? grupo.fechaFinVigencia.slice(0, 10) : '',
  };
}

export function GrupoFormSheet({ isOpen, onClose, grupo = null }: GrupoFormSheetProps) {
  const esEdicion = Boolean(grupo);
  const [tieneFechaFin, setTieneFechaFin] = useState(Boolean(grupo?.fechaFinVigencia));

  const crearGrupo = useCrearGrupo();
  const actualizarGrupo = useActualizarGrupo();
  const isSubmitting = crearGrupo.isPending || actualizarGrupo.isPending;

  const { data: gruposExistentes = [] } = useGrupos();
  const { data: pistas = [], isLoading: cargandoPistas } = usePistas();
  const { data: clubes = [] } = useClubes();

  const coloresPorClub = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const club of clubes) {
      if (club.colorHex) mapa.set(club.id, club.colorHex);
    }
    return mapa;
  }, [clubes]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<GrupoFormValues>({
    resolver: zodResolver(grupoSchema),
    defaultValues: crearValoresIniciales(grupo),
  });

  useEffect(() => {
    if (!isOpen) return;
    reset(crearValoresIniciales(grupo));
    setTieneFechaFin(Boolean(grupo?.fechaFinVigencia));
  }, [isOpen, grupo, reset]);

  useEffect(() => {
    if (isOpen && !esEdicion && pistas.length === 1 && !watch('pistaId')) {
      setValue('pistaId', String(pistas[0].id));
    }
  }, [isOpen, esEdicion, pistas, setValue, watch]);

  const nombreActual = watch('nombreGrupo') ?? '';
  const pistaIdActual = watch('pistaId') ?? '';
  const diaActual = watch('diaSemana') ?? '1';
  const horaInicioActual = watch('horaInicio') ?? '18:00';
  const horaFinActual = watch('horaFin') ?? '19:00';
  const capacidadActual = watch('capacidad') ?? '4';
  const modalidadActual = (watch('modalidadCobro') ?? 'POR_ALUMNO') as ModalidadCobro;
  const precioActual = watch('precioReferencia') ?? '';
  const fechaInicioActual = watch('fechaInicioVigencia') ?? obtenerFechaHoyIso();
  const fechaFinActual = watch('fechaFinVigencia') ?? '';

  const pistaSeleccionada = useMemo(
    () => pistas.find((p) => String(p.id) === pistaIdActual) ?? null,
    [pistas, pistaIdActual]
  );

  const alumnosFijosGrupo = grupo?.alumnosFijos ?? [];
  const minCapacidadRequerida = useMemo(() => {
    if (!grupo || alumnosFijosGrupo.length === 0) return 1;
    const maxPosicion = alumnosFijosGrupo.reduce(
      (max, a) => Math.max(max, a.posicionPista),
      0
    );
    return Math.max(1, alumnosFijosGrupo.length, maxPosicion);
  }, [grupo, alumnosFijosGrupo]);

  const maxCapacidadPista = Math.min(6, Math.max(1, pistaSeleccionada?.capacidadMaxima ?? 6));

  useEffect(() => {
    const capNum = Number(capacidadActual);
    if (capNum > maxCapacidadPista && maxCapacidadPista >= minCapacidadRequerida) {
      setValue('capacidad', String(maxCapacidadPista), { shouldDirty: true });
    } else if (capNum < minCapacidadRequerida) {
      setValue('capacidad', String(minCapacidadRequerida), { shouldDirty: true });
    }
  }, [capacidadActual, maxCapacidadPista, minCapacidadRequerida, setValue]);

  const duracionActualMin = Math.max(
    0,
    convertirHoraAMinutos(horaFinActual) - convertirHoraAMinutos(horaInicioActual)
  );

  const grupoEnConflicto = useMemo(
    () =>
      detectarConflictoConExistentes(
        gruposExistentes,
        Number(diaActual),
        horaInicioActual,
        horaFinActual,
        fechaInicioActual,
        tieneFechaFin ? fechaFinActual : '',
        grupo?.id ?? null
      ),
    [
      gruposExistentes,
      diaActual,
      horaInicioActual,
      horaFinActual,
      fechaInicioActual,
      tieneFechaFin,
      fechaFinActual,
      grupo?.id,
    ]
  );

  const simulacionPrecio = useMemo(() => {
    const precio = Number(precioActual);
    const cap = Math.max(1, Number(capacidadActual) || 4);
    if (!precioActual || Number.isNaN(precio) || precio < 0) return null;
    if (modalidadActual === 'PISTA_DIVIDIDA') {
      return `Pista cerrada a ${formateadorEuro.format(precio)} · ${formateadorEuro.format(precio / cap)}/alumno con ${cap}/${cap} plazas`;
    }
    return `Hasta ${formateadorEuro.format(precio * cap)}/sem (${formateadorEuro.format(precio * cap * 4)}/mes) con ${cap}/${cap} plazas`;
  }, [precioActual, capacidadActual, modalidadActual]);

  const nombreDiaActual =
    DIAS_SEMANA_OPCIONES.find((d) => d.valor === diaActual)?.nombre ?? 'Lunes';
  const colorClubActual = pistaSeleccionada
    ? coloresPorClub.get(pistaSeleccionada.clubId) ?? '#166534'
    : '#166534';

  const handleToggleFechaFin = (activo: boolean) => {
    setTieneFechaFin(activo);
    if (!activo) {
      setValue('fechaFinVigencia', '', { shouldValidate: true });
    }
  };

  const onSubmit = (values: GrupoFormValues) => {
    if (grupoEnConflicto) return;

    const payload: CrearGrupoHorarioRequest = {
      nombreGrupo: values.nombreGrupo.trim(),
      pistaId: Number(values.pistaId),
      diaSemana: Number(values.diaSemana),
      horaInicio: values.horaInicio,
      horaFin: values.horaFin,
      capacidad: Number(values.capacidad),
      modalidadCobro: values.modalidadCobro as ModalidadCobro,
      precioReferencia: Number(values.precioReferencia.trim()),
      fechaInicioVigencia: values.fechaInicioVigencia,
      fechaFinVigencia:
        tieneFechaFin && values.fechaFinVigencia ? values.fechaFinVigencia : null,
    };

    if (esEdicion && grupo) {
      actualizarGrupo.mutate(
        { grupoId: grupo.id, data: payload },
        {
          onSuccess: () => {
            onClose();
          },
        }
      );
      return;
    }

    crearGrupo.mutate(payload, {
      onSuccess: () => {
        reset(crearValoresIniciales(null));
        setTieneFechaFin(false);
        onClose();
      },
    });
  };

  const ocupadosActuales = alumnosFijosGrupo.length;
  const capacidadNum = Math.max(1, Number(capacidadActual) || 4);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={esEdicion ? 'Editar Grupo Horario' : 'Nuevo Grupo Horario'}
      description={
        esEdicion
          ? 'Actualiza pista, horario semanal, capacidad, tarifa o vigencia del grupo.'
          : 'Configura pista, franja semanal, modalidad de cobro y vigencia.'
      }
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Vista previa en vivo estilo Time-Grid */}
          <div className="relative overflow-hidden rounded-xl border border-green-800/15 bg-green-50/60 px-4 py-3 dark:border-green-800/40 dark:bg-green-950/30">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundColor: grupoEnConflicto ? '#DC2626' : colorClubActual }}
            />
            <div className="flex items-center justify-between gap-2 pl-1">
              <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                {nombreActual.trim() || 'Nombre del grupo horario'}
              </p>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-green-900 dark:text-green-300">
                {nombreDiaActual} · {horaInicioActual} - {horaFinActual}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 pl-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">
                {pistaSeleccionada
                  ? `${pistaSeleccionada.nombre} · ${pistaSeleccionada.clubNombre}`
                  : 'Selecciona una pista'}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {Array.from({ length: capacidadNum }).map((_, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={cn(
                      'h-2 w-2 rounded-full',
                      i < ocupadosActuales
                        ? 'bg-green-800 dark:bg-green-400'
                        : 'border border-dashed border-amber-500 bg-amber-50/70'
                    )}
                  />
                ))}
                <span className="ml-1 text-[11px] font-semibold tabular-nums text-slate-500">
                  {ocupadosActuales}/{capacidadActual}
                </span>
              </div>
            </div>
          </div>

          {/* Bloque 1: Identificación y pista */}
          <div className="space-y-4">
            <p className={sectionTitleClasses}>Identificación y pista</p>

            <div className="space-y-1.5">
              <Label htmlFor="grupo-nombre">Nombre del grupo *</Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="grupo-nombre"
                  placeholder="Ej. Nivel 3.5 · Tardes Lunes"
                  className="pl-9"
                  hasError={Boolean(errors.nombreGrupo)}
                  disabled={isSubmitting}
                  {...register('nombreGrupo')}
                />
              </div>
              {errors.nombreGrupo && (
                <p className={errorTextClasses}>{errors.nombreGrupo.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Pista física *</Label>
              <PistaSelector
                pistas={pistas}
                value={pistaIdActual}
                onChange={(id) => setValue('pistaId', id, { shouldValidate: true })}
                coloresPorClub={coloresPorClub}
                isLoading={cargandoPistas}
                disabled={isSubmitting}
                hasError={Boolean(errors.pistaId)}
              />
              {errors.pistaId && <p className={errorTextClasses}>{errors.pistaId.message}</p>}
            </div>
          </div>

          {/* Bloque 2: Día, horario y capacidad */}
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className={sectionTitleClasses}>Horario semanal y plazas</p>

            <div className="space-y-1.5">
              <Label>Día de la semana *</Label>
              <DiaSemanaSelector
                value={diaActual}
                onChange={(dia) => setValue('diaSemana', dia, { shouldValidate: true })}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Franja horaria *</Label>
                <div className="flex flex-wrap gap-1">
                  {DURACIONES_RAPIDAS.map(({ minutos, etiqueta }) => (
                    <button
                      key={minutos}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setValue('horaFin', sumarMinutosAHora(horaInicioActual, minutos), {
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
                        duracionActualMin === minutos
                          ? 'bg-green-800 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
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
                      id="grupo-hora-inicio"
                      type="time"
                      className="pl-9 tabular-nums"
                      hasError={Boolean(errors.horaInicio || grupoEnConflicto)}
                      disabled={isSubmitting}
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
                      id="grupo-hora-fin"
                      type="time"
                      className="pl-9 tabular-nums"
                      hasError={Boolean(errors.horaFin || grupoEnConflicto)}
                      disabled={isSubmitting}
                      {...register('horaFin')}
                    />
                  </div>
                  {errors.horaFin && <p className={errorTextClasses}>{errors.horaFin.message}</p>}
                </div>
              </div>

              {/* Alerta en vivo de solapamiento horario */}
              {grupoEnConflicto && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Conflicto horario detectado</p>
                    <p className="mt-0.5 leading-snug">
                      Se solapa con <strong>«{grupoEnConflicto.nombreGrupo}»</strong> (
                      {grupoEnConflicto.horaInicio.slice(0, 5)} -{' '}
                      {grupoEnConflicto.horaFin.slice(0, 5)} · {grupoEnConflicto.pistaNombre}).
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Capacidad de alumnos *</Label>
                <span className="text-[11px] text-slate-400">
                  {minCapacidadRequerida > 1
                    ? `Mín. ${minCapacidadRequerida} (ocup.) · Máx. ${maxCapacidadPista}`
                    : `Máx. pista: ${maxCapacidadPista}`}
                </span>
              </div>
              <CapacidadSelector
                value={capacidadActual}
                maximo={maxCapacidadPista}
                minimo={minCapacidadRequerida}
                onChange={(cap) => setValue('capacidad', cap, { shouldValidate: true })}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Bloque 3: Tarifa y vigencia */}
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className={sectionTitleClasses}>Tarifa y vigencia</p>

            <div className="space-y-1.5">
              <Label>Modalidad de cobro *</Label>
              <ModalidadCobroSelector
                value={modalidadActual}
                onChange={(mod) => setValue('modalidadCobro', mod, { shouldValidate: true })}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="grupo-precio-referencia">
                {modalidadActual === 'PISTA_DIVIDIDA'
                  ? 'Precio total de la pista (€) *'
                  : 'Precio por alumno (€) *'}
              </Label>
              <div className="relative">
                <Euro
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="grupo-precio-referencia"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder={modalidadActual === 'PISTA_DIVIDIDA' ? '60.00' : '15.00'}
                  className="pl-9 tabular-nums"
                  hasError={Boolean(errors.precioReferencia)}
                  disabled={isSubmitting}
                  {...register('precioReferencia')}
                />
              </div>
              {errors.precioReferencia ? (
                <p className={errorTextClasses}>{errors.precioReferencia.message}</p>
              ) : (
                simulacionPrecio && (
                  <p className="text-xs font-medium text-green-800 dark:text-green-400">
                    {simulacionPrecio}
                  </p>
                )
              )}
            </div>

            <VigenciaSection
              fechaInicio={fechaInicioActual}
              fechaFin={fechaFinActual}
              tieneFechaFin={tieneFechaFin}
              onToggleFechaFin={handleToggleFechaFin}
              onChangeFechaInicio={(val) =>
                setValue('fechaInicioVigencia', val, { shouldValidate: true })
              }
              onChangeFechaFin={(val) =>
                setValue('fechaFinVigencia', val, { shouldValidate: true })
              }
              errorInicio={errors.fechaInicioVigencia?.message}
              errorFin={errors.fechaFinVigencia?.message}
              disabled={isSubmitting}
            />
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
            disabled={Boolean(grupoEnConflicto)}
            className="min-w-[145px]"
          >
            {isSubmitting ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear Grupo'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default GrupoFormSheet;
