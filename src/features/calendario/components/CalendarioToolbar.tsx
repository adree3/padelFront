import { CalendarDays, CalendarRange, Filter, LayoutGrid } from 'lucide-react';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';
import { cn } from '@/utils/cn';

export type VistaCalendario = 'dia' | 'semana' | 'mes';

export interface CalendarioToolbarProps {
  vistaActiva: VistaCalendario;
  onChangeVista: (vista: VistaCalendario) => void;
  pistas: PistaDto[];
  filtroPistaId: number | 'TODAS';
  onChangeFiltroPista: (pistaId: number | 'TODAS') => void;
  totalSesiones: number;
}

const OPCIONES_VISTA: {
  id: VistaCalendario;
  etiqueta: string;
  icono: typeof CalendarDays;
}[] = [
  { id: 'dia', etiqueta: 'Día', icono: CalendarDays },
  { id: 'semana', etiqueta: 'Semana', icono: CalendarRange },
  { id: 'mes', etiqueta: 'Mes', icono: LayoutGrid },
];

export function CalendarioToolbar({
  vistaActiva,
  onChangeVista,
  pistas,
  filtroPistaId,
  onChangeFiltroPista,
  totalSesiones,
}: CalendarioToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
      {/* Filtros + contador */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex min-w-[200px] items-center">
          <Filter
            className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <select
            aria-label="Filtrar sesiones por pista"
            value={filtroPistaId === 'TODAS' ? 'TODAS' : String(filtroPistaId)}
            onChange={(e) => {
              const val = e.target.value;
              onChangeFiltroPista(val === 'TODAS' ? 'TODAS' : Number(val));
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs font-medium text-slate-700 transition-colors focus:border-green-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-600"
          >
            <option value="TODAS">Todas las pistas</option>
            {pistas.map((pista) => (
              <option key={pista.id} value={pista.id}>
                {pista.nombre}
                {pista.clubNombre ? ` · ${pista.clubNombre}` : ''}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-400 dark:text-slate-500">
          <strong className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
            {totalSesiones}
          </strong>{' '}
          {totalSesiones === 1 ? 'sesión en semana' : 'sesiones en semana'}
        </span>
      </div>

      {/* Selector segmentado de vista: Día | Semana | Mes */}
      <div
        className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100/80 p-1 lg:self-auto dark:border-slate-800 dark:bg-slate-950"
        role="tablist"
        aria-label="Modo de visualización del calendario"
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
                'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                activa
                  ? 'bg-white text-green-900 shadow-sm dark:bg-slate-800 dark:text-green-400'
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

export default CalendarioToolbar;
