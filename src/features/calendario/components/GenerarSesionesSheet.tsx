import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useGrupos } from '@/features/agenda/hooks/useGrupos';
import {
  useGenerarSesiones,
  type GenerarSesionesRequest,
} from '@/features/calendario/hooks/useSesiones';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const generarSesionesSchema = z
  .object({
    grupoHorarioId: z
      .string()
      .min(1, 'Selecciona un grupo horario')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Grupo no válido'),
    fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha de inicio válida'),
    fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha de fin válida'),
  })
  .refine((data) => data.fechaFin >= data.fechaInicio, {
    message: 'La fecha de fin debe ser igual o posterior a la fecha de inicio',
    path: ['fechaFin'],
  });

type GenerarSesionesFormValues = z.infer<typeof generarSesionesSchema>;

export interface GenerarSesionesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  fechaInicioDefecto: string;
  fechaFinDefecto: string;
}

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function GenerarSesionesSheet({
  isOpen,
  onClose,
  fechaInicioDefecto,
  fechaFinDefecto,
}: GenerarSesionesSheetProps) {
  const generarSesiones = useGenerarSesiones();
  const { data: grupos = [], isLoading: cargandoGrupos } = useGrupos();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GenerarSesionesFormValues>({
    resolver: zodResolver(generarSesionesSchema),
    defaultValues: {
      grupoHorarioId: '',
      fechaInicio: fechaInicioDefecto,
      fechaFin: fechaFinDefecto,
    },
  });

  const onSubmit = (values: GenerarSesionesFormValues) => {
    const payload: GenerarSesionesRequest = {
      grupoHorarioId: Number(values.grupoHorarioId),
      fechaInicio: values.fechaInicio,
      fechaFin: values.fechaFin,
    };

    generarSesiones.mutate(payload, {
      onSuccess: () => {
        reset({
          grupoHorarioId: '',
          fechaInicio: fechaInicioDefecto,
          fechaFin: fechaFinDefecto,
        });
        onClose();
      },
    });
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Generar Sesiones desde Agenda"
      description="Materializa las clases de un grupo fijo dentro del rango de fechas seleccionado."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="space-y-1.5">
            <Label htmlFor="generar-grupo">Grupo Horario *</Label>
            <select
              id="generar-grupo"
              disabled={generarSesiones.isPending || cargandoGrupos}
              className={cn(
                selectClasses,
                errors.grupoHorarioId && 'border-red-500 focus:ring-red-600'
              )}
              {...register('grupoHorarioId')}
            >
              <option value="">
                {cargandoGrupos ? 'Cargando grupos...' : 'Selecciona un grupo'}
              </option>
              {grupos.map((grupo) => (
                <option key={grupo.id} value={grupo.id}>
                  {grupo.nombreGrupo} · {grupo.pistaNombre}
                </option>
              ))}
            </select>
            {errors.grupoHorarioId && (
              <p className={errorTextClasses}>{errors.grupoHorarioId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="generar-fecha-inicio">Fecha de inicio *</Label>
              <Input
                id="generar-fecha-inicio"
                type="date"
                hasError={Boolean(errors.fechaInicio)}
                disabled={generarSesiones.isPending}
                {...register('fechaInicio')}
              />
              {errors.fechaInicio && (
                <p className={errorTextClasses}>{errors.fechaInicio.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="generar-fecha-fin">Fecha de fin *</Label>
              <Input
                id="generar-fecha-fin"
                type="date"
                hasError={Boolean(errors.fechaFin)}
                disabled={generarSesiones.isPending}
                {...register('fechaFin')}
              />
              {errors.fechaFin && <p className={errorTextClasses}>{errors.fechaFin.message}</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={generarSesiones.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={generarSesiones.isPending}>
            {generarSesiones.isPending ? 'Generando...' : 'Generar Sesiones'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default GenerarSesionesSheet;
