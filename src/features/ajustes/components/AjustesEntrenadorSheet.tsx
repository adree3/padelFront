import { useEffect, useState } from 'react';
import { CalendarClock, Clock, Loader2, Save } from 'lucide-react';
import {
  useActualizarAjustesEntrenador,
  useAjustesEntrenador,
} from '@/features/ajustes/hooks/useAjustesEntrenador';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';

export interface AjustesEntrenadorSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AjustesEntrenadorSheet({ isOpen, onClose }: AjustesEntrenadorSheetProps) {
  const { data: ajustes, isLoading } = useAjustesEntrenador(isOpen);
  const actualizarAjustes = useActualizarAjustesEntrenador();

  const [horasAntelacionFalta, setHorasAntelacionFalta] = useState('24');
  const [diasCaducidadBolsa, setDiasCaducidadBolsa] = useState('30');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !ajustes) return;
    setHorasAntelacionFalta(String(ajustes.horasAntelacionFalta));
    setDiasCaducidadBolsa(String(ajustes.diasCaducidadBolsa));
    setError(null);
  }, [isOpen, ajustes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const horas = Number(horasAntelacionFalta);
    const dias = Number(diasCaducidadBolsa);

    if (!Number.isInteger(horas) || horas < 0 || horas > 168) {
      setError('Las horas de antelación deben ser un entero entre 0 y 168.');
      return;
    }
    if (!Number.isInteger(dias) || dias < 1 || dias > 365) {
      setError('Los días de caducidad de la bolsa deben ser un entero entre 1 y 365.');
      return;
    }

    setError(null);
    actualizarAjustes.mutate(
      { horasAntelacionFalta: horas, diasCaducidadBolsa: dias },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Ajustes Operativos"
      description="Configura tu política por defecto de avisos por falta y caducidad de recuperaciones."
      className="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando ajustes...</span>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="ajustes-horas-falta">Antelación mínima para aviso de falta (horas)</Label>
                <div className="relative">
                  <Clock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="ajustes-horas-falta"
                    type="number"
                    min={0}
                    max={168}
                    step={1}
                    value={horasAntelacionFalta}
                    onChange={(e) => setHorasAntelacionFalta(e.target.value)}
                    className="pl-9 tabular-nums"
                    disabled={actualizarAjustes.isPending}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Se usará como referencia al registrar faltas, pero siempre podrás decidir manualmente si otorgas recuperación.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ajustes-dias-bolsa">Caducidad de bolsas de recuperación (días)</Label>
                <div className="relative">
                  <CalendarClock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="ajustes-dias-bolsa"
                    type="number"
                    min={1}
                    max={365}
                    step={1}
                    value={diasCaducidadBolsa}
                    onChange={(e) => setDiasCaducidadBolsa(e.target.value)}
                    className="pl-9 tabular-nums"
                    disabled={actualizarAjustes.isPending}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Plazo de vigencia que se aplicará automáticamente al crear una nueva bolsa por falta con aviso.
                </p>
              </div>

              {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={actualizarAjustes.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={actualizarAjustes.isPending}
            disabled={isLoading}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Guardar ajustes
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default AjustesEntrenadorSheet;
