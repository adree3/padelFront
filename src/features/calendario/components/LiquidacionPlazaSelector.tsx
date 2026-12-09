import { useEffect } from 'react';
import { Euro, Gift, Loader2, Ticket } from 'lucide-react';
import { useSaldoBonosAlumno } from '@/features/alumnos/hooks/useSuscripciones';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/utils/cn';

export type TipoLiquidacionPuntual = 'CLASE_SUELTA' | 'BONO' | 'INVITACION';

export interface LiquidacionPlazaSelectorProps {
  alumnoId: number | null;
  tipoLiquidacion: TipoLiquidacionPuntual;
  onChangeTipo: (tipo: TipoLiquidacionPuntual) => void;
  importe: string;
  onChangeImporte: (valor: string) => void;
  disabled?: boolean;
  inputIdPrefix?: string;
}

export function LiquidacionPlazaSelector({
  alumnoId,
  tipoLiquidacion,
  onChangeTipo,
  importe,
  onChangeImporte,
  disabled = false,
  inputIdPrefix = 'liq',
}: LiquidacionPlazaSelectorProps) {
  const { data: saldoBonos, isLoading: cargandoSaldo } = useSaldoBonosAlumno(alumnoId);

  const creditosDisponibles = saldoBonos?.creditosDisponiblesReales ?? 0;
  const sinCreditosBono = !alumnoId || cargandoSaldo || creditosDisponibles < 1;

  useEffect(() => {
    if (tipoLiquidacion === 'BONO' && alumnoId && !cargandoSaldo && creditosDisponibles < 1) {
      onChangeTipo('CLASE_SUELTA');
    }
  }, [alumnoId, cargandoSaldo, creditosDisponibles, tipoLiquidacion, onChangeTipo]);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Liquidación de la plaza</Label>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de liquidación">
          <button
            type="button"
            role="radio"
            aria-checked={tipoLiquidacion === 'CLASE_SUELTA'}
            disabled={disabled}
            onClick={() => onChangeTipo('CLASE_SUELTA')}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
              tipoLiquidacion === 'CLASE_SUELTA'
                ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-green-800/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            )}
          >
            <Euro className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clase Suelta</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={tipoLiquidacion === 'BONO'}
            disabled={disabled || sinCreditosBono}
            onClick={() => onChangeTipo('BONO')}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
              sinCreditosBono
                ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-600'
                : tipoLiquidacion === 'BONO'
                  ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-green-800/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            )}
          >
            {cargandoSaldo && alumnoId ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              Bono ({alumnoId ? (cargandoSaldo ? '…' : `${creditosDisponibles} disp.`) : '0 disp.'})
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={tipoLiquidacion === 'INVITACION'}
            disabled={disabled}
            onClick={() => {
              onChangeTipo('INVITACION');
              onChangeImporte('0');
            }}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
              tipoLiquidacion === 'INVITACION'
                ? 'border-sky-700 bg-sky-700 text-white shadow-sm dark:border-sky-600 dark:bg-sky-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-700/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            )}
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Invitación (0 €)</span>
          </button>
        </div>
      </div>

      {tipoLiquidacion === 'CLASE_SUELTA' && (
        <div className="space-y-1.5">
          <Label htmlFor={`${inputIdPrefix}-importe`}>Importe a cobrar al cierre (€)</Label>
          <div className="relative">
            <Euro
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              id={`${inputIdPrefix}-importe`}
              type="number"
              step="0.01"
              min={0}
              placeholder="15.00"
              value={importe}
              onChange={(e) => onChangeImporte(e.target.value)}
              disabled={disabled}
              className="pl-9 tabular-nums"
            />
          </div>
        </div>
      )}

      {tipoLiquidacion === 'BONO' && saldoBonos && (
        <p className="rounded-lg border border-green-200/80 bg-green-50/70 px-3 py-2 text-[11px] font-medium text-green-900 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300">
          Se descontará 1 crédito de su bono más próximo a caducar (FIFO) al finalizar la sesión.
          {saldoBonos.reservasFuturasConBono > 0 && (
            <span className="block text-green-800/80 dark:text-green-400/90">
              ({saldoBonos.clasesRestantesTotales} restantes − {saldoBonos.reservasFuturasConBono}{' '}
              en reservas futuras = {saldoBonos.creditosDisponiblesReales} disponibles reales)
            </span>
          )}
        </p>
      )}

      {tipoLiquidacion === 'INVITACION' && (
        <p className="rounded-lg border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-[11px] font-medium text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300">
          Cortesía / prueba a 0,00 €: no generará cargo ni descontará bonos al cerrar la clase.
        </p>
      )}
    </div>
  );
}

export default LiquidacionPlazaSelector;
