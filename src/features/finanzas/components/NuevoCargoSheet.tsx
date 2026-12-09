import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Euro, FileText, Users } from 'lucide-react';
import { useAlumnos, type AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoSearchSelect } from '@/features/alumnos/components/AlumnoSearchSelect';
import {
  useCrearCargo,
  type CrearCargoManualRequest,
  type OrigenCargo,
} from '@/features/finanzas/hooks/useFinanzas';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const nuevoCargoSchema = z.object({
  alumnoId: z
    .string()
    .min(1, 'Selecciona un alumno')
    .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Alumno no válido'),
  origenTipo: z.enum(['CLASE_SUELTA', 'CUOTA_MENSUAL', 'BONO', 'AJUSTE']),
  concepto: z
    .string()
    .trim()
    .min(1, 'El concepto es obligatorio')
    .max(255, 'Máximo 255 caracteres'),
  importeTotal: z
    .string()
    .trim()
    .min(1, 'El importe es obligatorio')
    .refine(
      (val) => !Number.isNaN(Number(val)) && Number(val) > 0,
      'Introduce un importe mayor que 0'
    ),
});

type NuevoCargoFormValues = z.infer<typeof nuevoCargoSchema>;

export interface NuevoCargoSheetProps {
  isOpen: boolean;
  onClose: () => void;
  alumnoInicialId?: number | null;
}

const OPCIONES_ORIGEN: { id: OrigenCargo; etiqueta: string }[] = [
  { id: 'CUOTA_MENSUAL', etiqueta: 'Cuota mensual' },
  { id: 'CLASE_SUELTA', etiqueta: 'Clase suelta' },
  { id: 'BONO', etiqueta: 'Bono' },
  { id: 'AJUSTE', etiqueta: 'Ajuste' },
];

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function NuevoCargoSheet({
  isOpen,
  onClose,
  alumnoInicialId = null,
}: NuevoCargoSheetProps) {
  const crearCargo = useCrearCargo();
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const alumnosPorId = useMemo(() => {
    const mapa = new Map<number, AlumnoDto>();
    for (const alumno of alumnos) {
      mapa.set(alumno.id, alumno);
    }
    return mapa;
  }, [alumnos]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<NuevoCargoFormValues>({
    resolver: zodResolver(nuevoCargoSchema),
    defaultValues: {
      alumnoId: alumnoInicialId ? String(alumnoInicialId) : '',
      origenTipo: 'CUOTA_MENSUAL',
      concepto: '',
      importeTotal: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    reset({
      alumnoId: alumnoInicialId ? String(alumnoInicialId) : '',
      origenTipo: 'CUOTA_MENSUAL',
      concepto: '',
      importeTotal: '',
    });
  }, [isOpen, alumnoInicialId, reset]);

  const alumnoIdActual = watch('alumnoId') ?? '';
  const origenActual = (watch('origenTipo') ?? 'CUOTA_MENSUAL') as OrigenCargo;

  const alumnoSeleccionado = useMemo(() => {
    const id = /^\d+$/.test(alumnoIdActual) ? Number(alumnoIdActual) : null;
    return id ? alumnosPorId.get(id) ?? null : null;
  }, [alumnoIdActual, alumnosPorId]);

  const nombrePagadorHabitual = useMemo(() => {
    if (!alumnoSeleccionado?.responsablePagoId) return null;
    const responsable = alumnosPorId.get(alumnoSeleccionado.responsablePagoId);
    if (responsable) {
      return `${responsable.nombre} ${responsable.apellidos}`.trim();
    }
    return alumnoSeleccionado.pagadorHabitualNombre || 'Titular familiar asignado';
  }, [alumnoSeleccionado, alumnosPorId]);

  const onSubmit = (values: NuevoCargoFormValues) => {
    const payload: CrearCargoManualRequest = {
      alumnoId: Number(values.alumnoId),
      origenTipo: values.origenTipo as OrigenCargo,
      concepto: values.concepto.trim(),
      importeTotal: Number(values.importeTotal),
    };

    crearCargo.mutate(payload, {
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
      title="Nuevo Cargo"
      description="Emite un cargo manual por cuota mensual, clase suelta, bono o ajuste."
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Alumno */}
          <div className="space-y-2">
            <Label>Alumno *</Label>
            <AlumnoSearchSelect
              alumnos={alumnos}
              value={alumnoIdActual}
              onChange={(id) => setValue('alumnoId', id, { shouldValidate: true })}
              isLoading={cargandoAlumnos}
              disabled={crearCargo.isPending}
              hasError={Boolean(errors.alumnoId)}
            />
            {errors.alumnoId && <p className={errorTextClasses}>{errors.alumnoId.message}</p>}

            {nombrePagadorHabitual && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  El cargo se asignará al pagador habitual:{' '}
                  <strong>{nombrePagadorHabitual}</strong>.
                </span>
              </div>
            )}
          </div>

          {/* Origen del cargo */}
          <div className="space-y-2">
            <Label>Tipo de cargo *</Label>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de cargo">
              {OPCIONES_ORIGEN.map(({ id, etiqueta }) => {
                const activo = origenActual === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    disabled={crearCargo.isPending}
                    onClick={() => setValue('origenTipo', id, { shouldValidate: true })}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                      activo
                        ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    )}
                  >
                    {etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Concepto */}
          <div className="space-y-1.5">
            <Label htmlFor="cargo-concepto">Concepto *</Label>
            <div className="relative">
              <FileText
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="cargo-concepto"
                placeholder="Ej. Cuota Diciembre · Grupo Tardes"
                className="pl-9"
                hasError={Boolean(errors.concepto)}
                disabled={crearCargo.isPending}
                {...register('concepto')}
              />
            </div>
            {errors.concepto && <p className={errorTextClasses}>{errors.concepto.message}</p>}
          </div>

          {/* Importe */}
          <div className="space-y-1.5">
            <Label htmlFor="cargo-importe">Importe total (€) *</Label>
            <div className="relative">
              <Euro
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="cargo-importe"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="60.00"
                className="pl-9 text-base font-semibold tabular-nums"
                hasError={Boolean(errors.importeTotal)}
                disabled={crearCargo.isPending}
                {...register('importeTotal')}
              />
            </div>
            {errors.importeTotal && (
              <p className={errorTextClasses}>{errors.importeTotal.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={crearCargo.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={crearCargo.isPending}>
            {crearCargo.isPending ? 'Creando cargo...' : 'Emitir Cargo'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default NuevoCargoSheet;
