import { ChevronDown, ChevronUp } from 'lucide-react';
import type { BloquesFueraDeVista } from '@/features/agenda/utils/agendaLayout';
import { cn } from '@/utils/cn';

export interface TimeGridScrollIndicatorsProps {
  fueraDeVista: BloquesFueraDeVista;
  onScrollArriba: () => void;
  onScrollAbajo: () => void;
  topOffsetClass?: string;
}

export function TimeGridScrollIndicators({
  fueraDeVista,
  onScrollArriba,
  onScrollAbajo,
  topOffsetClass = 'top-14',
}: TimeGridScrollIndicatorsProps) {
  const { cantidadArriba, cantidadAbajo } = fueraDeVista;

  if (cantidadArriba === 0 && cantidadAbajo === 0) {
    return null;
  }

  return (
    <>
      {cantidadArriba > 0 && (
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 z-30 hidden justify-center md:flex',
            topOffsetClass
          )}
        >
          <button
            type="button"
            onClick={onScrollArriba}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-green-800/20 bg-white/95 px-3 py-1 text-[11px] font-semibold text-green-900 shadow-md backdrop-blur-sm transition-all hover:bg-green-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 dark:border-green-700/50 dark:bg-slate-900/95 dark:text-green-300 dark:hover:bg-green-700 dark:hover:text-white"
          >
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {cantidadArriba} {cantidadArriba === 1 ? 'clase arriba' : 'clases arriba'}
            </span>
          </button>
        </div>
      )}

      {cantidadAbajo > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 hidden justify-center md:flex">
          <button
            type="button"
            onClick={onScrollAbajo}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-green-800/20 bg-white/95 px-3 py-1 text-[11px] font-semibold text-green-900 shadow-md backdrop-blur-sm transition-all hover:bg-green-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 dark:border-green-700/50 dark:bg-slate-900/95 dark:text-green-300 dark:hover:bg-green-700 dark:hover:text-white"
          >
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {cantidadAbajo} {cantidadAbajo === 1 ? 'clase abajo' : 'clases abajo'}
            </span>
          </button>
        </div>
      )}
    </>
  );
}

export default TimeGridScrollIndicators;
