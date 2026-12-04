import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  useMarcarFalta,
  type MarcarFaltaRequest,
} from '@/features/operativa/hooks/useOperativa';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

const marcarFaltaSchema = z.object({
  conAviso: z.boolean(),
});

type MarcarFaltaFormValues = z.infer<typeof marcarFaltaSchema>;

export interface MarcarFaltaSheetProps {
  isOpen: boolean;
  onClose: () => void;
  asistenciaId: number;
  alumnoNombre: string;
}

export function MarcarFaltaSheet({
  isOpen,
  onClose,
  asistenciaId,
  alumnoNombre,
}: MarcarFaltaSheetProps) {
  const marcarFalta = useMarcarFalta();

  const { handleSubmit, watch, setValue, reset } = useForm<MarcarFaltaFormValues>({
    resolver: zodResolver(marcarFaltaSchema),
    defaultValues: {
      conAviso: true,
    },
  });

  const conAviso = watch('conAviso');

  useEffect(() => {
    if (isOpen) {
      reset({ conAviso: true });
    }
  }, [isOpen, asistenciaId, reset]);

  const onSubmit = (values: MarcarFaltaFormValues) => {
    const payload: MarcarFaltaRequest = {
      conAviso: values.conAviso,
      generaDerechoRecuperacion: values.conAviso,
    };

    marcarFalta.mutate(
      { asistenciaId, payload },
      {
        onSuccess: () => {
          reset({ conAviso: true });
          onClose();
        },
      }
    );
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Falta de Asistencia"
      description={
        alumnoNombre
          ? `Indica el motivo de la ausencia para ${alumnoNombre}.`
          : 'Indica si la falta del alumno ha sido con aviso previo.'
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="space-y-2.5">
            <Label>Tipo de falta</Label>

            <button
              type="button"
              disabled={marcarFalta.isPending}
              onClick={() => setValue('conAviso', true, { shouldValidate: true })}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors',
                conAviso
                  ? 'border-green-800 bg-green-50/70 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
              )}
            >
              <CheckCircle2
                className={cn(
                  'mt-0.5 h-5 w-5 shrink-0',
                  conAviso
                    ? 'text-green-800 dark:text-green-400'
                    : 'text-slate-400 dark:text-slate-500'
                )}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Falta con aviso
                </p>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  El alumno avisó con antelación. Se generará automáticamente un derecho de
                  recuperación en su bolsa.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={marcarFalta.isPending}
              onClick={() => setValue('conAviso', false, { shouldValidate: true })}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors',
                !conAviso
                  ? 'border-red-600 bg-red-50/70 ring-1 ring-red-600/20 dark:border-red-500 dark:bg-red-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
              )}
            >
              <AlertCircle
                className={cn(
                  'mt-0.5 h-5 w-5 shrink-0',
                  !conAviso
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-400 dark:text-slate-500'
                )}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Falta sin aviso
                </p>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Ausencia sin previo aviso. No genera derecho a recuperación.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={marcarFalta.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={marcarFalta.isPending}>
            {marcarFalta.isPending ? 'Guardando...' : 'Confirmar Falta'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default MarcarFaltaSheet;
