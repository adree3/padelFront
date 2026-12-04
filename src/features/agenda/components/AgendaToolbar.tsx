import { CalendarRange, Columns3, LayoutGrid, MapPin } from 'lucide-react';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';
import { cn } from '@/utils/cn';

export type VistaAgenda = 'horario' | 'pistas' | 'tarjetas';

export interface AgendaToolbarProps {
  vistaActiva: VistaAgenda;
  onChangeVista: (vista: VistaAgenda) => void;
  pistas: PistaDto[];
  filtroPistaId: number | 'TODAS';
  onChangeFiltroPista: (pistaId: number | 'TODAS') => void;
  soloVigentes: boolean;
  onChangeSoloVigentes: (soloVigentes: boolean) => void;
  totalGrupos: number;
}

const OPCIONES_VISTA: {
  id: VistaAgenda;
  etiqueta: string;
  icono: typeof LayoutGrid;
}[] = [
  { id: 'horario', etiqueta: 'Horario', icono: CalendarRange },
  { id: 'pistas', etiqueta: 'Pistas', icono: Columns3 },
  { id: 'tarjetas', etiqueta: 'Tarjetas', icono: LayoutGrid },
];

const selectClasses =
  'h-9 rounded-lg border border-slate-300 bg-white pl-8 pr-8 text-xs font-medium text-slate-700 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-600 dark:focus:ring-green-700';

export function AgendaToolbar({
  vistaActiva,
  onChangeVista,
  pistas,
  filtroPistaId,
  onChangeFiltroPista,
  soloVigentes,
  onChangeSoloVigentes,
  totalGrupos,
}: AgendaToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
      {/* Filtros izquierdos */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <MapPin
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            aria-label="Filtrar por pista"
            value={filtroPistaId === 'TODAS' ? 'TODAS' : String(filtroPistaId)}
            onChange={(event) => {
              const valor = event.target.value;
              onChangeFiltroPista(valor === 'TODAS' ? 'TODAS' : Number(valor));
            }}
            className={selectClasses}
          >
            <option value="TODAS">Todas las pistas</option>
            {pistas.map((pista) => (
              <option key={pista.id} value={pista.id}>
                {pista.nombre} · {pista.clubNombre}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:bg-slate-800/60">
          <button
            type="button"
            role="switch"
            aria-checked={soloVigentes}
            onClick={() => onChangeSoloVigentes(!soloVigentes)}
            className={cn(
              'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
              soloVigentes ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
            )}
          >
            <span
              className={cn(
                'inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform',
                soloVigentes ? 'translate-x-3.5' : 'translate-x-0.5'
              )}
            />
          </button>
          <span>Solo vigentes</span>
        </label>

        <span className="text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">
          {totalGrupos} {totalGrupos === 1 ? 'grupo' : 'grupos'}
        </span>
      </div>

      {/* Selector de vista derecho */}
      <div
        role="tablist"
        aria-label="Modo de visualización de la agenda"
        className="inline-flex self-start rounded-lg border border-slate-200/80 bg-slate-50/80 p-1 dark:border-slate-800 dark:bg-slate-950/50 lg:self-auto"
      >
        {OPCIONES_VISTA.map(({ id, etiqueta, icono: Icono }) => {
          const activa = vistaActiva === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => onChangeVista(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                activa
                  ? 'bg-green-800 text-white shadow-sm dark:bg-green-700'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              )}
            >
              <Icono className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{etiqueta}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default AgendaToolbar;
