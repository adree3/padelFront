import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarClock, Euro, Layers, Tags } from 'lucide-react';
import {
  useActualizarServicio,
  useCrearServicio,
  type CrearServicioRequest,
  type ServicioDto,
  type TipoFacturacion,
} from '@/features/servicios/hooks/useServicios';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const TIPOS_SERVICIO: {
  valor: TipoFacturacion;
  titulo: string;
  subtitulo: string;
}[] = [
  { valor: 'BONO_CLASES', titulo: 'Bono de clases', subtitulo: 'Pack prepago (ej. 5 o 10 clases)' },
  { valor: 'CUOTA_MENSUAL', titulo: 'Cuota mensual', subtitulo: 'Tarifa plana recurrente al mes' },
  { valor: 'CLASE_SUELTA', titulo: 'Clase suelta', subtitulo: 'Tarifa por sesión individual' },
  { valor: 'PRECIO_PISTA', titulo: 'Precio pista', subtitulo: 'Tarifa de pista completa/compartida' },
];

const servicioSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(150, 'Máximo 150 caracteres'),
    tipoFacturacion: z.enum(['BONO_CLASES', 'CUOTA_MENSUAL', 'CLASE_SUELTA', 'PRECIO_PISTA']),
    precio: z
      .string()
      .trim()
      .min(1, 'Introduce el precio')
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, 'Introduce un precio válido (≥ 0)'),
    numeroClasesIncluidas: z.string().trim().optional().or(z.literal('')),
    diasPorSemana: z.string().trim().optional().or(z.literal('')),
    diasCaducidad: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1),
        'Debe ser un número entero mayor o igual a 1'
      )
      .optional()
      .or(z.literal('')),
    descripcion: z.string().trim().max(500, 'Máximo 500 caracteres').optional().or(z.literal('')),
  })
  .superRefine((datos, ctx) => {
    if (datos.tipoFacturacion === 'BONO_CLASES') {
      const val = datos.numeroClasesIncluidas?.trim() ?? '';
      if (!val || !/^\d+$/.test(val) || Number(val) < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['numeroClasesIncluidas'],
          message: 'Indica cuántas clases incluye el bono (mínimo 1)',
        });
      }
    }
    if (datos.tipoFacturacion === 'CUOTA_MENSUAL') {
      const val = datos.diasPorSemana?.trim() ?? '';
      if (!val || !/^\d+$/.test(val) || Number(val) < 1 || Number(val) > 7) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['diasPorSemana'],
          message: 'Indica cuántos días por semana incluye la mensualidad (1 a 7)',
        });
      }
    }
  });

type ServicioFormValues = z.infer<typeof servicioSchema>;

export interface ServicioFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  servicio?: ServicioDto | null;
}

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function ServicioFormSheet({ isOpen, onClose, servicio = null }: ServicioFormSheetProps) {
  const esEdicion = Boolean(servicio);
  const crearServicio = useCrearServicio();
  const actualizarServicio = useActualizarServicio();
  const isSubmitting = crearServicio.isPending || actualizarServicio.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ServicioFormValues>({
    resolver: zodResolver(servicioSchema),
    defaultValues: {
      nombre: '',
      tipoFacturacion: 'BONO_CLASES',
      precio: '',
      numeroClasesIncluidas: '10',
      diasPorSemana: '1',
      diasCaducidad: '90',
      descripcion: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    if (servicio) {
      reset({
        nombre: servicio.nombre,
        tipoFacturacion: servicio.tipoFacturacion,
        precio: String(servicio.precio),
        numeroClasesIncluidas:
          servicio.numeroClasesIncluidas !== null ? String(servicio.numeroClasesIncluidas) : '',
        diasPorSemana:
          servicio.diasPorSemana !== null ? String(servicio.diasPorSemana) : '1',
        diasCaducidad: servicio.diasCaducidad !== null ? String(servicio.diasCaducidad) : '',
        descripcion: servicio.descripcion ?? '',
      });
      return;
    }

    reset({
      nombre: '',
      tipoFacturacion: 'BONO_CLASES',
      precio: '',
      numeroClasesIncluidas: '10',
      diasPorSemana: '1',
      diasCaducidad: '90',
      descripcion: '',
    });
  }, [isOpen, servicio, reset]);

  const tipoActual = watch('tipoFacturacion');
  const diasPorSemanaActual = watch('diasPorSemana') ?? '1';

  const handleSeleccionarTipo = (tipo: TipoFacturacion) => {
    setValue('tipoFacturacion', tipo, { shouldValidate: true });
    if (tipo !== 'BONO_CLASES') {
      setValue('numeroClasesIncluidas', '', { shouldValidate: false });
    } else if (!watch('numeroClasesIncluidas')) {
      setValue('numeroClasesIncluidas', '10', { shouldValidate: false });
    }
    if (tipo === 'CUOTA_MENSUAL' && !watch('diasPorSemana')) {
      setValue('diasPorSemana', '1', { shouldValidate: false });
    }
  };

  const onSubmit = (values: ServicioFormValues) => {
    const payload: CrearServicioRequest = {
      nombre: values.nombre.trim(),
      descripcion: values.descripcion?.trim() ? values.descripcion.trim() : null,
      tipoFacturacion: values.tipoFacturacion,
      precio: Number(values.precio),
      numeroClasesIncluidas:
        values.tipoFacturacion === 'BONO_CLASES' && values.numeroClasesIncluidas?.trim()
          ? Number(values.numeroClasesIncluidas.trim())
          : null,
      diasPorSemana:
        values.tipoFacturacion === 'CUOTA_MENSUAL' && values.diasPorSemana?.trim()
          ? Number(values.diasPorSemana.trim())
          : null,
      diasCaducidad: values.diasCaducidad?.trim() ? Number(values.diasCaducidad.trim()) : null,
    };

    if (esEdicion && servicio) {
      actualizarServicio.mutate(
        { id: servicio.id, data: { ...payload, activo: servicio.activo } },
        { onSuccess: () => onClose() }
      );
      return;
    }

    crearServicio.mutate(payload, {
      onSuccess: () => onClose(),
    });
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={esEdicion ? 'Editar Servicio / Tarifa' : 'Nuevo Servicio / Tarifa'}
      description={
        esEdicion
          ? 'Actualiza el precio, validez o características de esta tarifa.'
          : 'Define un bono de clases, cuota mensual o tarifa por sesión para tu escuela.'
      }
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Tipo de facturación */}
          <div className="space-y-2">
            <Label>Tipo de tarifa *</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TIPOS_SERVICIO.map((opcion) => {
                const seleccionado = tipoActual === opcion.valor;
                return (
                  <button
                    key={opcion.valor}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSeleccionarTipo(opcion.valor)}
                    className={cn(
                      'rounded-xl border px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                      seleccionado
                        ? 'border-green-800 bg-green-50/80 ring-1 ring-green-800/20 dark:border-green-500 dark:bg-green-950/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                    )}
                  >
                    <p
                      className={cn(
                        'text-xs font-semibold',
                        seleccionado
                          ? 'text-green-900 dark:text-green-300'
                          : 'text-slate-800 dark:text-slate-100'
                      )}
                    >
                      {opcion.titulo}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {opcion.subtitulo}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nombre */}
          <div className="space-y-1.5">
            <Label htmlFor="servicio-nombre">Nombre de la tarifa *</Label>
            <div className="relative">
              <Tags
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="servicio-nombre"
                placeholder={
                  tipoActual === 'BONO_CLASES'
                    ? 'Ej. Bono 10 clases particulares'
                    : tipoActual === 'CUOTA_MENSUAL'
                      ? 'Ej. Escuela Adultos 2 días/sem'
                      : 'Ej. Clase suelta grupal'
                }
                className="pl-9"
                hasError={Boolean(errors.nombre)}
                disabled={isSubmitting}
                {...register('nombre')}
              />
            </div>
            {errors.nombre && <p className={errorTextClasses}>{errors.nombre.message}</p>}
          </div>

          {/* Precio + campos específicos */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="servicio-precio">Precio (€) *</Label>
              <div className="relative">
                <Euro
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="servicio-precio"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="0.00"
                  className="pl-9 tabular-nums"
                  hasError={Boolean(errors.precio)}
                  disabled={isSubmitting}
                  {...register('precio')}
                />
              </div>
              {errors.precio && <p className={errorTextClasses}>{errors.precio.message}</p>}
            </div>

            {tipoActual === 'BONO_CLASES' && (
              <div className="space-y-1.5">
                <Label htmlFor="servicio-clases">Clases incluidas *</Label>
                <div className="relative">
                  <Layers
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="servicio-clases"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="10"
                    className="pl-9 tabular-nums"
                    hasError={Boolean(errors.numeroClasesIncluidas)}
                    disabled={isSubmitting}
                    {...register('numeroClasesIncluidas')}
                  />
                </div>
                {errors.numeroClasesIncluidas && (
                  <p className={errorTextClasses}>{errors.numeroClasesIncluidas.message}</p>
                )}
              </div>
            )}

            {tipoActual === 'CUOTA_MENSUAL' && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Días por semana incluidos *</Label>
                <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Días por semana">
                  {[1, 2, 3, 4, 5, 6, 7].map((dia) => {
                    const activo = Number(diasPorSemanaActual) === dia;
                    return (
                      <button
                        key={dia}
                        type="button"
                        role="radio"
                        aria-checked={activo}
                        disabled={isSubmitting}
                        onClick={() =>
                          setValue('diasPorSemana', String(dia), { shouldValidate: true })
                        }
                        className={cn(
                          'flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                          activo
                            ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-green-800/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                        )}
                      >
                        <span className="text-sm tabular-nums">{dia}</span>
                        <span
                          className={cn(
                            'text-[10px] font-medium',
                            activo ? 'text-green-100' : 'text-slate-400'
                          )}
                        >
                          {dia === 1 ? 'día' : 'días'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.diasPorSemana && (
                  <p className={errorTextClasses}>{errors.diasPorSemana.message}</p>
                )}
              </div>
            )}

            {(tipoActual === 'BONO_CLASES' || tipoActual === 'CUOTA_MENSUAL') && (
              <div className="space-y-1.5">
                <Label htmlFor="servicio-caducidad">Caducidad en días (opcional)</Label>
                <div className="relative">
                  <CalendarClock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="servicio-caducidad"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="Sin caducidad"
                    className="pl-9 tabular-nums"
                    hasError={Boolean(errors.diasCaducidad)}
                    disabled={isSubmitting}
                    {...register('diasCaducidad')}
                  />
                </div>
                {errors.diasCaducidad && (
                  <p className={errorTextClasses}>{errors.diasCaducidad.message}</p>
                )}
              </div>
            )}
          </div>

          {/* Descripción */}
          <div className="space-y-1.5">
            <Label htmlFor="servicio-descripcion">Descripción (opcional)</Label>
            <textarea
              id="servicio-descripcion"
              rows={3}
              placeholder="Condiciones, horario aplicable o notas internas..."
              disabled={isSubmitting}
              className={cn(
                'w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900 dark:text-slate-100',
                errors.descripcion
                  ? 'border-red-500'
                  : 'border-slate-200 dark:border-slate-700'
              )}
              {...register('descripcion')}
            />
            {errors.descripcion && (
              <p className={errorTextClasses}>{errors.descripcion.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} className="min-w-[140px]">
            {isSubmitting
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Crear Servicio'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default ServicioFormSheet;
