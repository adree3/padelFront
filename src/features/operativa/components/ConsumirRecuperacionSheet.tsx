import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import {
  useBolsaRecuperaciones,
  useConsumirRecuperacion,
  type ConsumirRecuperacionRequest,
} from '@/features/operativa/hooks/useOperativa';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const TODAS_POSICIONES = [1, 2, 3, 4] as const;

function crearRecuperacionSchema(posicionesLibres: number[]) {
  return z.object({
    alumnoId: z
      .string()
      .min(1, 'Selecciona un alumno')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Alumno no válido'),
    bolsaRecuperacionId: z
      .string()
      .min(1, 'Selecciona una bolsa de recuperación pendiente')
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, 'Bolsa no válida'),
    posicionPista: z
      .string()
      .min(1, 'Selecciona una posición libre en pista')
      .refine(
        (val) => /^\d+$/.test(val) && posicionesLibres.includes(Number(val)),
        'La posición seleccionada no está disponible'
      ),
  });
}

type ConsumirRecuperacionFormValues = {
  alumnoId: string;
  bolsaRecuperacionId: string;
  posicionPista: string;
};

export interface ConsumirRecuperacionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  sesionDestinoId: number;
  posicionesOcupadas: number[];
}

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

const errorTextClasses = 'text-xs font-medium text-red-600 dark:text-red-400';

export function ConsumirRecuperacionSheet({
  isOpen,
  onClose,
  sesionDestinoId,
  posicionesOcupadas,
}: ConsumirRecuperacionSheetProps) {
  const consumirRecuperacion = useConsumirRecuperacion();
  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();

  const posicionesLibres = useMemo(
    () => TODAS_POSICIONES.filter((pos) => !posicionesOcupadas.includes(pos)),
    [posicionesOcupadas]
  );

  const primeraPosicionLibre = posicionesLibres[0] ? String(posicionesLibres[0]) : '';

  const schema = useMemo(() => crearRecuperacionSchema(posicionesLibres), [posicionesLibres]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ConsumirRecuperacionFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      alumnoId: '',
      bolsaRecuperacionId: '',
      posicionPista: primeraPosicionLibre,
    },
  });

  const alumnoIdSeleccionado = watch('alumnoId');
  const alumnoIdNumerico = /^\d+$/.test(alumnoIdSeleccionado)
    ? Number(alumnoIdSeleccionado)
    : null;

  const { data: bolsas = [], isLoading: cargandoBolsas } =
    useBolsaRecuperaciones(alumnoIdNumerico);

  const bolsasPendientes = useMemo(
    () => bolsas.filter((bolsa) => bolsa.estado === 'PENDIENTE'),
    [bolsas]
  );

  useEffect(() => {
    if (isOpen) {
      reset({
        alumnoId: '',
        bolsaRecuperacionId: '',
        posicionPista: primeraPosicionLibre,
      });
    }
  }, [isOpen, sesionDestinoId, primeraPosicionLibre, reset]);

  useEffect(() => {
    setValue('bolsaRecuperacionId', '');
  }, [alumnoIdSeleccionado, setValue]);

  const onSubmit = (values: ConsumirRecuperacionFormValues) => {
    const payload: ConsumirRecuperacionRequest = {
      bolsaRecuperacionId: Number(values.bolsaRecuperacionId),
      sesionClaseDestinoId: sesionDestinoId,
      posicionPista: Number(values.posicionPista),
    };

    consumirRecuperacion.mutate(payload, {
      onSuccess: () => {
        reset({
          alumnoId: '',
          bolsaRecuperacionId: '',
          posicionPista: primeraPosicionLibre,
        });
        onClose();
      },
    });
  };

  const sinPlazasLibres = posicionesLibres.length === 0;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Añadir Recuperación"
      description="Asigna una clase pendiente de la bolsa de recuperación a una posición libre de esta sesión."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {sinPlazasLibres && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-400">
              Las 4 posiciones de esta sesión ya están ocupadas. Marca primero una falta para
              liberar una plaza.
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="rec-alumno">Alumno *</Label>
            <select
              id="rec-alumno"
              disabled={consumirRecuperacion.isPending || cargandoAlumnos || sinPlazasLibres}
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
                  {alumno.clasesRecuperarDisponibles > 0
                    ? ` (${alumno.clasesRecuperarDisponibles} disp.)`
                    : ''}
                </option>
              ))}
            </select>
            {errors.alumnoId && <p className={errorTextClasses}>{errors.alumnoId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-bolsa">Bolsa de recuperación pendiente *</Label>
            <select
              id="rec-bolsa"
              disabled={
                !alumnoIdNumerico ||
                cargandoBolsas ||
                consumirRecuperacion.isPending ||
                sinPlazasLibres
              }
              className={cn(
                selectClasses,
                errors.bolsaRecuperacionId && 'border-red-500 focus:ring-red-600'
              )}
              {...register('bolsaRecuperacionId')}
            >
              <option value="">
                {!alumnoIdNumerico
                  ? 'Selecciona primero un alumno'
                  : cargandoBolsas
                    ? 'Cargando bolsas pendientes...'
                    : bolsasPendientes.length === 0
                      ? 'Este alumno no tiene recuperaciones pendientes'
                      : 'Selecciona una recuperación'}
              </option>
              {bolsasPendientes.map((bolsa) => (
                <option key={bolsa.id} value={bolsa.id}>
                  Origen {bolsa.fechaSesionOrigen} · Caduca {bolsa.fechaCaducidad}
                </option>
              ))}
            </select>
            {errors.bolsaRecuperacionId && (
              <p className={errorTextClasses}>{errors.bolsaRecuperacionId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-posicion">Posición en pista *</Label>
            <select
              id="rec-posicion"
              disabled={consumirRecuperacion.isPending || sinPlazasLibres}
              className={cn(
                selectClasses,
                errors.posicionPista && 'border-red-500 focus:ring-red-600'
              )}
              {...register('posicionPista')}
            >
              {sinPlazasLibres ? (
                <option value="">Sin posiciones libres</option>
              ) : (
                posicionesLibres.map((posicion) => (
                  <option key={posicion} value={posicion}>
                    Posición {posicion} (Libre)
                  </option>
                ))
              )}
            </select>
            {errors.posicionPista && (
              <p className={errorTextClasses}>{errors.posicionPista.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={consumirRecuperacion.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={consumirRecuperacion.isPending}
            disabled={sinPlazasLibres || bolsasPendientes.length === 0}
          >
            {consumirRecuperacion.isPending ? 'Asignando...' : 'Añadir Recuperación'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default ConsumirRecuperacionSheet;
