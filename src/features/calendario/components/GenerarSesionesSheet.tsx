import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers, User } from 'lucide-react';
import { useGrupos } from '@/features/agenda/hooks/useGrupos';
import {
  useGenerarSesiones,
  useGenerarSesionesMasivo,
} from '@/features/calendario/hooks/useSesiones';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

type ModoGeneracion = 'masivo' | 'grupo';

function crearSchema(modo: ModoGeneracion) {
  return z
    .object({
      grupoHorarioId: z.string(),
      fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha de inicio válida'),
      fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha de fin válida'),
    })
    .refine((data) => data.fechaFin >= data.fechaInicio, {
      message: 'La fecha de fin debe ser igual o posterior a la fecha de inicio',
      path: ['fechaFin'],
    })
    .refine(
      (data) =>
        modo === 'masivo' ||
        (/^\d+$/.test(data.grupoHorarioId) && Number(data.grupoHorarioId) > 0),
      {
        message: 'Selecciona un grupo horario',
        path: ['grupoHorarioId'],
      }
    );
}

type GenerarSesionesFormValues = {
  grupoHorarioId: string;
  fechaInicio: string;
  fechaFin: string;
};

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
  const [modo, setModo] = useState<ModoGeneracion>('masivo');

  const generarDesdeGrupo = useGenerarSesiones();
  const generarMasivo = useGenerarSesionesMasivo();
  const isSubmitting = generarDesdeGrupo.isPending || generarMasivo.isPending;

  const { data: grupos = [], isLoading: cargandoGrupos } = useGrupos();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GenerarSesionesFormValues>({
    resolver: zodResolver(crearSchema(modo)),
    defaultValues: {
      grupoHorarioId: '',
      fechaInicio: fechaInicioDefecto,
      fechaFin: fechaFinDefecto,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setModo('masivo');
    reset({
      grupoHorarioId: '',
      fechaInicio: fechaInicioDefecto,
      fechaFin: fechaFinDefecto,
    });
  }, [isOpen, fechaInicioDefecto, fechaFinDefecto, reset]);

  const onSubmit = (values: GenerarSesionesFormValues) => {
    if (modo === 'masivo') {
      generarMasivo.mutate(
        {
          fechaInicio: values.fechaInicio,
          fechaFin: values.fechaFin,
        },
        {
          onSuccess: () => onClose(),
        }
      );
      return;
    }

    generarDesdeGrupo.mutate(
      {
        grupoHorarioId: Number(values.grupoHorarioId),
        fechaInicio: values.fechaInicio,
        fechaFin: values.fechaFin,
      },
      {
        onSuccess: () => onClose(),
      }
    );
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Generar Sesiones desde Agenda"
      description="Materializa sesiones respetando vigencias y saltando automáticamente días bloqueados."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Selector de alcance */}
          <div className="space-y-2">
            <Label>Alcance de generación</Label>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Alcance">
              <button
                type="button"
                role="radio"
                aria-checked={modo === 'masivo'}
                disabled={isSubmitting}
                onClick={() => setModo('masivo')}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3 text-left transition-all',
                  modo === 'masivo'
                    ? 'border-green-800 bg-green-50/75 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                )}
              >
                <div className="flex items-center gap-2">
                  <Layers
                    className={cn(
                      'h-4 w-4',
                      modo === 'masivo' ? 'text-green-800 dark:text-green-400' : 'text-slate-400'
                    )}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Todos los grupos
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Generación masiva de toda la agenda vigente.
                </p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={modo === 'grupo'}
                disabled={isSubmitting}
                onClick={() => setModo('grupo')}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3 text-left transition-all',
                  modo === 'grupo'
                    ? 'border-green-800 bg-green-50/75 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                )}
              >
                <div className="flex items-center gap-2">
                  <User
                    className={cn(
                      'h-4 w-4',
                      modo === 'grupo' ? 'text-green-800 dark:text-green-400' : 'text-slate-400'
                    )}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Un solo grupo
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Materializa únicamente un grupo concreto.
                </p>
              </button>
            </div>
          </div>

          {modo === 'grupo' && (
            <div className="space-y-1.5">
              <Label htmlFor="generar-grupo">Grupo Horario *</Label>
              <select
                id="generar-grupo"
                disabled={isSubmitting || cargandoGrupos}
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
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="generar-fecha-inicio">Fecha de inicio *</Label>
              <Input
                id="generar-fecha-inicio"
                type="date"
                hasError={Boolean(errors.fechaInicio)}
                disabled={isSubmitting}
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
                disabled={isSubmitting}
                {...register('fechaFin')}
              />
              {errors.fechaFin && <p className={errorTextClasses}>{errors.fechaFin.message}</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isSubmitting
              ? 'Generando...'
              : modo === 'masivo'
                ? 'Generar Toda la Agenda'
                : 'Generar Grupo'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default GenerarSesionesSheet;
