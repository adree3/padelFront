import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import {
  useRegistrarPago,
  type MetodoPago,
  type RegistrarPagoRequest,
} from '@/features/finanzas/hooks/useFinanzas';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

function obtenerFechaHoraLocalActual(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  const horas = String(ahora.getHours()).padStart(2, '0');
  const minutos = String(ahora.getMinutes()).padStart(2, '0');
  return `${anio}-${mes}-${dia}T${horas}:${minutos}`;
}

const registrarPagoSchema = z.object({
  metodoPago: z.enum(['EFECTIVO', 'TRANSFERENCIA', 'BIZUM', 'TARJETA']),
  importe: z
    .string()
    .trim()
    .min(1, 'El importe es obligatorio')
    .refine(
      (val) => !Number.isNaN(Number(val)) && Number(val) > 0,
      'Introduce un importe mayor que 0'
    ),
  fechaPago: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, 'Indica una fecha y hora válidas'),
  alumnoId: z
    .string()
    .refine((val) => val === '' || (/^\d+$/.test(val) && Number(val) > 0), 'Alumno no válido')
    .optional()
    .or(z.literal('')),
  nombreOrdenanteBanco: z
    .string()
    .trim()
    .max(150, 'Máximo 150 caracteres')
    .optional()
    .or(z.literal('')),
  referenciaExternaBanco: z
    .string()
    .trim()
    .max(120, 'Máximo 120 caracteres')
    .optional()
    .or(z.literal('')),
});

type RegistrarPagoFormValues = z.infer<typeof registrarPagoSchema>;

export interface RegistrarPagoSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

const textoONull = (valor?: string): string | null => {
  const limpio = valor?.trim();
  return limpio ? limpio : null;
};

export function RegistrarPagoSheet({ isOpen, onClose }: RegistrarPagoSheetProps) {
  const registrarPagoMutation = useRegistrarPago();
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RegistrarPagoFormValues>({
    resolver: zodResolver(registrarPagoSchema),
    defaultValues: {
      metodoPago: 'BIZUM',
      importe: '',
      fechaPago: obtenerFechaHoraLocalActual(),
      alumnoId: '',
      nombreOrdenanteBanco: '',
      referenciaExternaBanco: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        metodoPago: 'BIZUM',
        importe: '',
        fechaPago: obtenerFechaHoraLocalActual(),
        alumnoId: '',
        nombreOrdenanteBanco: '',
        referenciaExternaBanco: '',
      });
    }
  }, [isOpen, reset]);

  const onSubmit = (values: RegistrarPagoFormValues) => {
    const fechaNormalizada =
      values.fechaPago.length === 16 ? `${values.fechaPago}:00` : values.fechaPago;

    const payload: RegistrarPagoRequest = {
      metodoPago: values.metodoPago as MetodoPago,
      importe: Number(values.importe),
      fechaPago: fechaNormalizada,
      alumnoId: values.alumnoId ? Number(values.alumnoId) : null,
      nombreOrdenanteBanco: textoONull(values.nombreOrdenanteBanco),
      referenciaExternaBanco: textoONull(values.referenciaExternaBanco),
    };

    registrarPagoMutation.mutate(payload, {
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
      title="Registrar Pago"
      description="Anota un ingreso recibido por efectivo, Bizum, transferencia o tarjeta."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pago-metodo">Método de pago *</Label>
              <select
                id="pago-metodo"
                disabled={registrarPagoMutation.isPending}
                className={cn(
                  selectClasses,
                  errors.metodoPago && 'border-red-500 focus:ring-red-600'
                )}
                {...register('metodoPago')}
              >
                <option value="BIZUM">Bizum</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA">Tarjeta</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pago-importe">Importe (€) *</Label>
              <Input
                id="pago-importe"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="45.00"
                hasError={Boolean(errors.importe)}
                disabled={registrarPagoMutation.isPending}
                {...register('importe')}
              />
              {errors.importe && <p className={errorTextClasses}>{errors.importe.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pago-fecha">Fecha y hora del pago *</Label>
            <Input
              id="pago-fecha"
              type="datetime-local"
              hasError={Boolean(errors.fechaPago)}
              disabled={registrarPagoMutation.isPending}
              {...register('fechaPago')}
            />
            {errors.fechaPago && <p className={errorTextClasses}>{errors.fechaPago.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pago-alumno">Alumno (opcional)</Label>
            <select
              id="pago-alumno"
              disabled={registrarPagoMutation.isPending || cargandoAlumnos}
              className={cn(
                selectClasses,
                errors.alumnoId && 'border-red-500 focus:ring-red-600'
              )}
              {...register('alumnoId')}
            >
              <option value="">
                {cargandoAlumnos ? 'Cargando alumnos...' : 'Sin asignar por ahora'}
              </option>
              {alumnos.map((alumno) => (
                <option key={alumno.id} value={alumno.id}>
                  {alumno.nombre} {alumno.apellidos}
                </option>
              ))}
            </select>
            {errors.alumnoId && <p className={errorTextClasses}>{errors.alumnoId.message}</p>}
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="space-y-1.5">
              <Label htmlFor="pago-ordenante">Nombre ordenante banco (opcional)</Label>
              <Input
                id="pago-ordenante"
                placeholder="Ej. María López García"
                hasError={Boolean(errors.nombreOrdenanteBanco)}
                disabled={registrarPagoMutation.isPending}
                {...register('nombreOrdenanteBanco')}
              />
              {errors.nombreOrdenanteBanco && (
                <p className={errorTextClasses}>{errors.nombreOrdenanteBanco.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pago-referencia">Referencia externa banco (opcional)</Label>
              <Input
                id="pago-referencia"
                placeholder="Ej. BIZ-2026-00912"
                hasError={Boolean(errors.referenciaExternaBanco)}
                disabled={registrarPagoMutation.isPending}
                {...register('referenciaExternaBanco')}
              />
              {errors.referenciaExternaBanco && (
                <p className={errorTextClasses}>{errors.referenciaExternaBanco.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={registrarPagoMutation.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={registrarPagoMutation.isPending}>
            {registrarPagoMutation.isPending ? 'Registrando...' : 'Guardar Pago'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default RegistrarPagoSheet;
