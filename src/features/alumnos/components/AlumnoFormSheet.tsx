import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { IdCard, Mail, Phone, User } from 'lucide-react';
import {
  useActualizarAlumno,
  useAlumnos,
  useCrearAlumno,
  type AlumnoDto,
  type CrearAlumnoRequest,
  type ModalidadPago,
} from '@/features/alumnos/hooks/useAlumnos';
import {
  ModalidadPagoSelector,
  NIVELES_RAPIDOS,
  PagoFamiliarSection,
} from '@/features/alumnos/components/AlumnoFormSections';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const alumnoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(100, 'Máximo 100 caracteres'),
  apellidos: z
    .string()
    .trim()
    .min(1, 'Los apellidos son obligatorios')
    .max(150, 'Máximo 150 caracteres'),
  apodo: z.string().trim().max(80, 'Máximo 80 caracteres').optional().or(z.literal('')),
  dni: z.string().trim().max(20, 'Máximo 20 caracteres').optional().or(z.literal('')),
  telefono: z.string().trim().max(25, 'Máximo 25 caracteres').optional().or(z.literal('')),
  email: z
    .string()
    .trim()
    .max(150, 'Máximo 150 caracteres')
    .email('Introduce un correo electrónico válido')
    .optional()
    .or(z.literal('')),
  nivelJuego: z.string().trim().max(50, 'Máximo 50 caracteres').optional().or(z.literal('')),
  modalidadPagoDefecto: z
    .enum(['POR_CLASE', 'CUOTA_MENSUAL', 'BONO'])
    .optional()
    .or(z.literal('')),
  pagadorHabitualNombre: z
    .string()
    .trim()
    .max(150, 'Máximo 150 caracteres')
    .optional()
    .or(z.literal('')),
  responsablePagoId: z.string().trim().optional().or(z.literal('')),
});

type AlumnoFormValues = z.infer<typeof alumnoSchema>;

export interface AlumnoFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  alumno?: AlumnoDto | null;
}

const VALORES_VACIOS: AlumnoFormValues = {
  nombre: '',
  apellidos: '',
  apodo: '',
  dni: '',
  telefono: '',
  email: '',
  nivelJuego: '',
  modalidadPagoDefecto: 'POR_CLASE',
  pagadorHabitualNombre: '',
  responsablePagoId: '',
};

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';
const sectionTitleClasses =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500';

const textoONull = (valor?: string): string | null => {
  const limpio = valor?.trim();
  return limpio ? limpio : null;
};

function mapearAlumnoAFormulario(alumno?: AlumnoDto | null): AlumnoFormValues {
  if (!alumno) return VALORES_VACIOS;
  return {
    nombre: alumno.nombre ?? '',
    apellidos: alumno.apellidos ?? '',
    apodo: alumno.apodo ?? '',
    dni: alumno.dni ?? '',
    telefono: alumno.telefono ?? '',
    email: alumno.email ?? '',
    nivelJuego: alumno.nivelJuego ?? '',
    modalidadPagoDefecto: alumno.modalidadPagoDefecto ?? 'POR_CLASE',
    pagadorHabitualNombre: alumno.pagadorHabitualNombre ?? '',
    responsablePagoId: alumno.responsablePagoId ? String(alumno.responsablePagoId) : '',
  };
}

export function AlumnoFormSheet({ isOpen, onClose, alumno = null }: AlumnoFormSheetProps) {
  const crearAlumno = useCrearAlumno();
  const actualizarAlumno = useActualizarAlumno();
  const { data: todosAlumnos = [] } = useAlumnos();

  const esEdicion = Boolean(alumno);
  const isPending = crearAlumno.isPending || actualizarAlumno.isPending;
  const [tienePagoFamiliar, setTienePagoFamiliar] = useState(false);

  const alumnosParaResponsable = useMemo(
    () => todosAlumnos.filter((item) => !alumno || item.id !== alumno.id),
    [todosAlumnos, alumno]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AlumnoFormValues>({
    resolver: zodResolver(alumnoSchema),
    defaultValues: mapearAlumnoAFormulario(alumno),
  });

  useEffect(() => {
    if (isOpen) {
      reset(mapearAlumnoAFormulario(alumno));
      setTienePagoFamiliar(
        Boolean(alumno?.responsablePagoId || alumno?.pagadorHabitualNombre)
      );
    }
  }, [isOpen, alumno, reset]);

  const nombreActual = watch('nombre') ?? '';
  const apellidosActual = watch('apellidos') ?? '';
  const apodoActual = watch('apodo') ?? '';
  const nivelActual = watch('nivelJuego') ?? '';
  const modalidadActual = watch('modalidadPagoDefecto') ?? 'POR_CLASE';
  const responsableActual = watch('responsablePagoId') ?? '';
  const pagadorNombreActual = watch('pagadorHabitualNombre') ?? '';

  const handleToggleFamiliar = (activo: boolean) => {
    setTienePagoFamiliar(activo);
    if (!activo) {
      setValue('responsablePagoId', '');
      setValue('pagadorHabitualNombre', '');
    }
  };

  const onSubmit = (values: AlumnoFormValues) => {
    const payload: CrearAlumnoRequest = {
      nombre: values.nombre.trim(),
      apellidos: values.apellidos.trim(),
      apodo: textoONull(values.apodo),
      dni: textoONull(values.dni),
      telefono: textoONull(values.telefono),
      email: textoONull(values.email),
      nivelJuego: textoONull(values.nivelJuego),
      modalidadPagoDefecto: (values.modalidadPagoDefecto || null) as ModalidadPago | null,
      pagadorHabitualNombre: tienePagoFamiliar ? textoONull(values.pagadorHabitualNombre) : null,
      responsablePagoId:
        tienePagoFamiliar && values.responsablePagoId ? Number(values.responsablePagoId) : null,
    };

    const onSuccess = () => {
      reset(VALORES_VACIOS);
      setTienePagoFamiliar(false);
      onClose();
    };

    if (esEdicion && alumno) {
      actualizarAlumno.mutate({ uuid: alumno.uuid, data: payload }, { onSuccess });
      return;
    }

    crearAlumno.mutate(payload, { onSuccess });
  };

  const nombrePreview = `${nombreActual.trim()} ${apellidosActual.trim()}`.trim();

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={esEdicion ? 'Editar Alumno' : 'Nuevo Alumno'}
      description={
        esEdicion
          ? 'Actualiza la ficha del jugador y sus preferencias de cobro.'
          : 'Alta rápida de alumno en el directorio de tu club.'
      }
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Vista previa en vivo del perfil */}
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
            <Avatar
              nombre={nombreActual || 'N'}
              apellidos={apellidosActual || 'A'}
              identificador={alumno?.uuid ?? (nombrePreview || 'nuevo-alumno')}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                {nombrePreview || 'Nombre del alumno'}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {apodoActual.trim()
                  ? `"${apodoActual.trim()}"${nivelActual ? ` · Nivel ${nivelActual}` : ''}`
                  : nivelActual
                    ? `Nivel ${nivelActual}`
                    : 'Vista previa de la ficha'}
              </p>
            </div>
          </div>

          {/* Bloque 1: Identidad y contacto */}
          <div className="space-y-4">
            <p className={sectionTitleClasses}>Identidad y contacto</p>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alumno-nombre">Nombre *</Label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="alumno-nombre"
                    placeholder="Laura"
                    className="pl-9"
                    hasError={Boolean(errors.nombre)}
                    disabled={isPending}
                    {...register('nombre')}
                  />
                </div>
                {errors.nombre && <p className={errorTextClasses}>{errors.nombre.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alumno-apellidos">Apellidos *</Label>
                <Input
                  id="alumno-apellidos"
                  placeholder="Martínez Ruiz"
                  hasError={Boolean(errors.apellidos)}
                  disabled={isPending}
                  {...register('apellidos')}
                />
                {errors.apellidos && (
                  <p className={errorTextClasses}>{errors.apellidos.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alumno-telefono">Teléfono</Label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="alumno-telefono"
                    type="tel"
                    placeholder="600 123 456"
                    className="pl-9"
                    hasError={Boolean(errors.telefono)}
                    disabled={isPending}
                    {...register('telefono')}
                  />
                </div>
                {errors.telefono && <p className={errorTextClasses}>{errors.telefono.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alumno-email">Correo electrónico</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="alumno-email"
                    type="email"
                    placeholder="laura@club.es"
                    className="pl-9"
                    hasError={Boolean(errors.email)}
                    disabled={isPending}
                    {...register('email')}
                  />
                </div>
                {errors.email && <p className={errorTextClasses}>{errors.email.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alumno-apodo">Apodo</Label>
                <Input
                  id="alumno-apodo"
                  placeholder="Opcional (ej. Lau)"
                  hasError={Boolean(errors.apodo)}
                  disabled={isPending}
                  {...register('apodo')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alumno-dni">DNI / NIE</Label>
                <div className="relative">
                  <IdCard
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="alumno-dni"
                    placeholder="Opcional"
                    className="pl-9"
                    hasError={Boolean(errors.dni)}
                    disabled={isPending}
                    {...register('dni')}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bloque 2: Perfil deportivo y modalidad */}
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className={sectionTitleClasses}>Perfil deportivo y tarifa</p>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="alumno-nivel">Nivel de juego</Label>
                <div className="flex flex-wrap gap-1">
                  {NIVELES_RAPIDOS.map((nivel) => (
                    <button
                      key={nivel}
                      type="button"
                      disabled={isPending}
                      onClick={() => setValue('nivelJuego', nivel, { shouldDirty: true })}
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
                        nivelActual === nivel
                          ? 'bg-green-800 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      )}
                    >
                      {nivel}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                id="alumno-nivel"
                placeholder="Selecciona un nivel arriba o escribe uno personalizado"
                hasError={Boolean(errors.nivelJuego)}
                disabled={isPending}
                {...register('nivelJuego')}
              />
            </div>

            <div className="space-y-2">
              <Label>Modalidad de pago habitual</Label>
              <ModalidadPagoSelector
                value={modalidadActual}
                onChange={(valor) =>
                  setValue('modalidadPagoDefecto', valor as ModalidadPago, { shouldDirty: true })
                }
                disabled={isPending}
              />
            </div>
          </div>

          {/* Bloque 3: Pago familiar opcional */}
          <PagoFamiliarSection
            activado={tienePagoFamiliar}
            onToggle={handleToggleFamiliar}
            responsableId={responsableActual}
            pagadorNombre={pagadorNombreActual}
            alumnosDisponibles={alumnosParaResponsable}
            onSelectResponsable={(id, nombre) => {
              setValue('responsablePagoId', id, { shouldDirty: true });
              if (nombre) {
                setValue('pagadorHabitualNombre', nombre, { shouldDirty: true });
              }
            }}
            onChangePagadorNombre={(nombre) =>
              setValue('pagadorHabitualNombre', nombre, { shouldDirty: true })
            }
            disabled={isPending}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isPending} className="min-w-[140px]">
            {isPending
              ? esEdicion
                ? 'Guardando...'
                : 'Creando...'
              : esEdicion
                ? 'Editar Alumno'
                : 'Crear Alumno'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default AlumnoFormSheet;
