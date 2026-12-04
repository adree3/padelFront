import { CalendarDays, CreditCard, Ticket, Users } from 'lucide-react';
import type { AlumnoDto, ModalidadPago } from '@/features/alumnos/hooks/useAlumnos';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/utils/cn';

export const NIVELES_RAPIDOS = ['2.0', '2.5', '3.0', '3.5', '4.0', '4.5'] as const;

const OPCIONES_MODALIDAD: {
  valor: ModalidadPago;
  etiqueta: string;
  subtitulo: string;
  icono: typeof CreditCard;
}[] = [
  {
    valor: 'POR_CLASE',
    etiqueta: 'Por clase',
    subtitulo: 'Pago suelto',
    icono: CreditCard,
  },
  {
    valor: 'CUOTA_MENSUAL',
    etiqueta: 'Mensual',
    subtitulo: 'Cuota fija',
    icono: CalendarDays,
  },
  {
    valor: 'BONO',
    etiqueta: 'Bono',
    subtitulo: 'Prepago',
    icono: Ticket,
  },
];

const selectClasses =
  'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-600 dark:focus:ring-green-700';

interface ModalidadSelectorProps {
  value: string;
  onChange: (valor: ModalidadPago) => void;
  disabled?: boolean;
}

export function ModalidadPagoSelector({
  value,
  onChange,
  disabled = false,
}: ModalidadSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Modalidad de pago">
      {OPCIONES_MODALIDAD.map(({ valor, etiqueta, subtitulo, icono: Icono }) => {
        const seleccionada = value === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={seleccionada}
            disabled={disabled}
            onClick={() => onChange(valor)}
            className={cn(
              'flex flex-col items-start rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:pointer-events-none disabled:opacity-60',
              seleccionada
                ? 'border-green-800 bg-green-50/70 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            )}
          >
            <Icono
              className={cn(
                'h-4 w-4',
                seleccionada
                  ? 'text-green-800 dark:text-green-400'
                  : 'text-slate-400 dark:text-slate-500'
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                'mt-2 text-xs font-semibold',
                seleccionada
                  ? 'text-green-900 dark:text-green-300'
                  : 'text-slate-800 dark:text-slate-200'
              )}
            >
              {etiqueta}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{subtitulo}</span>
          </button>
        );
      })}
    </div>
  );
}

interface PagoFamiliarSectionProps {
  activado: boolean;
  onToggle: (activo: boolean) => void;
  responsableId: string;
  pagadorNombre: string;
  alumnosDisponibles: AlumnoDto[];
  onSelectResponsable: (id: string, nombreCompleto: string) => void;
  onChangePagadorNombre: (nombre: string) => void;
  disabled?: boolean;
}

export function PagoFamiliarSection({
  activado,
  onToggle,
  responsableId,
  pagadorNombre,
  alumnosDisponibles,
  onSelectResponsable,
  onChangePagadorNombre,
  disabled = false,
}: PagoFamiliarSectionProps) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Pago a cargo de un familiar
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vincula otro alumno como responsable habitual de cobro
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={activado}
          disabled={disabled}
          onClick={() => onToggle(!activado)}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:opacity-50',
            activado ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
          )}
        >
          <span
            className={cn(
              'inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform',
              activado ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>

      {activado && (
        <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
          <div className="space-y-1.5">
            <Label htmlFor="alumno-responsable">Alumno responsable</Label>
            <select
              id="alumno-responsable"
              value={responsableId}
              disabled={disabled}
              className={selectClasses}
              onChange={(e) => {
                const selectedId = e.target.value;
                const elegido = alumnosDisponibles.find((a) => String(a.id) === selectedId);
                onSelectResponsable(
                  selectedId,
                  elegido ? `${elegido.nombre} ${elegido.apellidos}`.trim() : ''
                );
              }}
            >
              <option value="">Selecciona un alumno titular...</option>
              {alumnosDisponibles.map((item) => (
                <option key={item.uuid} value={item.id}>
                  {item.nombre} {item.apellidos}
                  {item.telefono ? ` · ${item.telefono}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="alumno-pagador">Nombre del pagador habitual</Label>
            <Input
              id="alumno-pagador"
              value={pagadorNombre}
              onChange={(e) => onChangePagadorNombre(e.target.value)}
              placeholder="Se autocompleta o escribe el nombre del titular"
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </div>
  );
}
