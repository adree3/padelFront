import { useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import {
  useCargosPendientes,
  useConciliarPago,
  type ConciliarPagoRequest,
} from '@/features/finanzas/hooks/useFinanzas';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

type ConciliarPagoFormValues = {
  alumnoId: string;
  cargoAlumnoId: string;
  importeAplicado: string;
};

export interface ConciliarPagoSheetProps {
  isOpen: boolean;
  onClose: () => void;
  pagoId: number;
  importeDisponible: number;
  alumnoIdInicial?: number | null;
  pagoResumen?: string;
}

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function ConciliarPagoSheet({
  isOpen,
  onClose,
  pagoId,
  importeDisponible,
  alumnoIdInicial,
  pagoResumen,
}: ConciliarPagoSheetProps) {
  const conciliarMutation = useConciliarPago();
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const alumnoInicialStr = alumnoIdInicial ? String(alumnoIdInicial) : '';
  const limiteMaximoRef = useRef<number>(importeDisponible);

  const schema = useMemo(
    () =>
      z.object({
        alumnoId: z
          .string()
          .min(1, 'Selecciona un alumno')
          .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Alumno no válido'),
        cargoAlumnoId: z
          .string()
          .min(1, 'Selecciona el cargo a saldar')
          .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Cargo no válido'),
        importeAplicado: z
          .string()
          .trim()
          .min(1, 'Indica el importe a aplicar')
          .refine(
            (val) => !Number.isNaN(Number(val)) && Number(val) > 0,
            'El importe debe ser mayor que 0'
          )
          .superRefine((val, ctx) => {
            if (Number(val) > limiteMaximoRef.current + 0.0001) {
              ctx.addIssue({
                code: 'custom',
                message: `El importe no puede superar ${formateadorEuro.format(limiteMaximoRef.current)}`,
              });
            }
          }),
      }),
    []
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ConciliarPagoFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      alumnoId: alumnoInicialStr,
      cargoAlumnoId: '',
      importeAplicado: importeDisponible > 0 ? importeDisponible.toFixed(2) : '',
    },
  });

  const alumnoIdSeleccionado = watch('alumnoId');
  const cargoIdSeleccionado = watch('cargoAlumnoId');

  const alumnoIdNumerico = /^\d+$/.test(alumnoIdSeleccionado)
    ? Number(alumnoIdSeleccionado)
    : null;

  const { data: cargosPendientes = [], isLoading: cargandoCargos } =
    useCargosPendientes(alumnoIdNumerico);

  const cargoSeleccionado = useMemo(
    () => cargosPendientes.find((cargo) => String(cargo.id) === cargoIdSeleccionado),
    [cargosPendientes, cargoIdSeleccionado]
  );

  const limiteAplicable = cargoSeleccionado
    ? Math.min(importeDisponible, cargoSeleccionado.importePendiente)
    : importeDisponible;

  limiteMaximoRef.current = limiteAplicable;

  useEffect(() => {
    if (isOpen) {
      reset({
        alumnoId: alumnoInicialStr,
        cargoAlumnoId: '',
        importeAplicado: importeDisponible > 0 ? importeDisponible.toFixed(2) : '',
      });
    }
  }, [isOpen, pagoId, alumnoInicialStr, importeDisponible, reset]);

  useEffect(() => {
    setValue('cargoAlumnoId', '');
  }, [alumnoIdSeleccionado, setValue]);

  useEffect(() => {
    if (cargoSeleccionado) {
      const importeSugerido = Math.min(importeDisponible, cargoSeleccionado.importePendiente);
      setValue('importeAplicado', importeSugerido.toFixed(2), { shouldValidate: true });
    }
  }, [cargoSeleccionado, importeDisponible, setValue]);

  const onSubmit = (values: ConciliarPagoFormValues) => {
    const payload: ConciliarPagoRequest = {
      pagoId,
      cargoAlumnoId: Number(values.cargoAlumnoId),
      importeAplicado: Number(values.importeAplicado),
    };

    conciliarMutation.mutate(payload, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Conciliar Pago"
      description={
        pagoResumen
          ? `Aplica ${formateadorEuro.format(importeDisponible)} del pago (${pagoResumen}) a un cargo pendiente.`
          : `Importe disponible para conciliar: ${formateadorEuro.format(importeDisponible)}.`
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Disponible en este pago
            </span>
            <span className="font-display text-lg font-bold tabular-nums text-green-800 dark:text-green-400">
              {formateadorEuro.format(importeDisponible)}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="conciliar-alumno">Alumno *</Label>
            <select
              id="conciliar-alumno"
              disabled={conciliarMutation.isPending || cargandoAlumnos}
              className={cn(
                selectClasses,
                errors.alumnoId && 'border-red-500 focus:ring-red-600'
              )}
              {...register('alumnoId')}
            >
              <option value="">
                {cargandoAlumnos ? 'Cargando alumnos...' : 'Selecciona un alumno'}
              </option>
              {alumnos.map((alumno) => (
                <option key={alumno.id} value={alumno.id}>
                  {alumno.nombre} {alumno.apellidos}
                </option>
              ))}
            </select>
            {errors.alumnoId && <p className={errorTextClasses}>{errors.alumnoId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="conciliar-cargo">Cargo pendiente a saldar *</Label>
            <select
              id="conciliar-cargo"
              disabled={!alumnoIdNumerico || cargandoCargos || conciliarMutation.isPending}
              className={cn(
                selectClasses,
                errors.cargoAlumnoId && 'border-red-500 focus:ring-red-600'
              )}
              {...register('cargoAlumnoId')}
            >
              <option value="">
                {!alumnoIdNumerico
                  ? 'Selecciona primero un alumno'
                  : cargandoCargos
                    ? 'Cargando cargos pendientes...'
                    : cargosPendientes.length === 0
                      ? 'Este alumno no tiene cargos pendientes'
                      : 'Selecciona un cargo'}
              </option>
              {cargosPendientes.map((cargo) => (
                <option key={cargo.id} value={cargo.id}>
                  {cargo.concepto} · Pendiente: {formateadorEuro.format(cargo.importePendiente)}
                </option>
              ))}
            </select>
            {errors.cargoAlumnoId && (
              <p className={errorTextClasses}>{errors.cargoAlumnoId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="conciliar-importe">Importe a aplicar (€) *</Label>
            <Input
              id="conciliar-importe"
              type="number"
              step="0.01"
              min="0.01"
              max={limiteAplicable}
              hasError={Boolean(errors.importeAplicado)}
              disabled={conciliarMutation.isPending || !cargoSeleccionado}
              {...register('importeAplicado')}
            />
            {cargoSeleccionado && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Máximo aplicable:{' '}
                <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  {formateadorEuro.format(limiteAplicable)}
                </span>
              </p>
            )}
            {errors.importeAplicado && (
              <p className={errorTextClasses}>{errors.importeAplicado.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={conciliarMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={conciliarMutation.isPending}
            disabled={!cargoSeleccionado}
          >
            {conciliarMutation.isPending ? 'Conciliando...' : 'Aplicar Conciliación'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default ConciliarPagoSheet;
