import { CalendarDays, Divide, MapPin, Users } from 'lucide-react';
import type { ModalidadCobro } from '@/features/agenda/hooks/useGrupos';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

export const DIAS_SEMANA_OPCIONES = [
  { valor: '1', corto: 'L', nombre: 'Lunes' },
  { valor: '2', corto: 'M', nombre: 'Martes' },
  { valor: '3', corto: 'X', nombre: 'Miércoles' },
  { valor: '4', corto: 'J', nombre: 'Jueves' },
  { valor: '5', corto: 'V', nombre: 'Viernes' },
  { valor: '6', corto: 'S', nombre: 'Sábado' },
  { valor: '7', corto: 'D', nombre: 'Domingo' },
] as const;

export const DURACIONES_RAPIDAS = [
  { minutos: 45, etiqueta: '45 min' },
  { minutos: 60, etiqueta: '1 h' },
  { minutos: 90, etiqueta: '1 h 30' },
  { minutos: 120, etiqueta: '2 h' },
] as const;

const OPCIONES_MODALIDAD: {
  valor: ModalidadCobro;
  titulo: string;
  descripcion: string;
  icono: typeof Users;
}[] = [
  {
    valor: 'POR_ALUMNO',
    titulo: 'Por alumno',
    descripcion: 'Tarifa fija individual por cada alumno inscrito.',
    icono: Users,
  },
  {
    valor: 'PISTA_DIVIDIDA',
    titulo: 'Pista dividida',
    descripcion: 'Coste cerrado de pista repartido entre los alumnos.',
    icono: Divide,
  },
];

export function PistaSelector({
  pistas,
  value,
  onChange,
  coloresPorClub,
  isLoading,
  disabled,
  hasError,
}: {
  pistas: PistaDto[];
  value: string;
  onChange: (pistaId: string) => void;
  coloresPorClub: Map<number, string>;
  isLoading: boolean;
  disabled?: boolean;
  hasError?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (pistas.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-3.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
        No hay pistas registradas. Crea una primero en Instalaciones.
      </div>
    );
  }

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-2 sm:grid-cols-2',
        hasError && 'rounded-xl p-1 ring-1 ring-red-500'
      )}
      role="radiogroup"
      aria-label="Seleccionar pista"
    >
      {pistas.map((pista) => {
        const seleccionada = value === String(pista.id);
        const colorClub = coloresPorClub.get(pista.clubId) ?? '#166534';

        return (
          <button
            key={pista.id}
            type="button"
            role="radio"
            aria-checked={seleccionada}
            disabled={disabled}
            onClick={() => onChange(String(pista.id))}
            className={cn(
              'relative flex items-start gap-2.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:pointer-events-none disabled:opacity-60',
              seleccionada
                ? 'border-green-800 bg-green-50/75 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            )}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundColor: colorClub }}
            />
            <MapPin
              className={cn(
                'mt-0.5 h-4 w-4 shrink-0',
                seleccionada ? 'text-green-800 dark:text-green-400' : 'text-slate-400'
              )}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {pista.nombre}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {pista.clubNombre} · Máx. {pista.capacidadMaxima ?? 4}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function DiaSemanaSelector({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (dia: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Día de la semana">
      {DIAS_SEMANA_OPCIONES.map((dia) => {
        const activo = value === dia.valor;
        return (
          <Tooltip key={dia.valor} content={dia.nombre} className="w-full">
            <button
              type="button"
              role="radio"
              aria-checked={activo}
              aria-label={dia.nombre}
              disabled={disabled}
              onClick={() => onChange(dia.valor)}
              className={cn(
                'flex h-10 w-full flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:pointer-events-none disabled:opacity-60',
                activo
                  ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              {dia.corto}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function CapacidadSelector({
  value,
  maximo,
  minimo = 1,
  onChange,
  disabled,
}: {
  value: string;
  maximo: number;
  minimo?: number;
  onChange: (capacidad: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Capacidad de plazas">
      {[1, 2, 3, 4, 5, 6].map((plazas) => {
        const activa = Number(value) === plazas;
        const excedePista = plazas > maximo;
        const inferiorAOcupados = plazas < minimo;
        const bloqueado = excedePista || inferiorAOcupados;
        const titulo = excedePista
          ? `La pista admite máximo ${maximo} jugadores`
          : inferiorAOcupados
            ? `Hay alumnos asignados hasta la posición ${minimo}`
            : `${plazas} ${plazas === 1 ? 'plaza' : 'plazas'}`;

        return (
          <Tooltip key={plazas} content={titulo} className="w-full">
            <button
              type="button"
              role="radio"
              aria-checked={activa}
              aria-label={titulo}
              disabled={disabled || bloqueado}
              onClick={() => onChange(String(plazas))}
              className={cn(
                'h-9 w-full rounded-lg border text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                activa
                  ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                  : bloqueado
                    ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 dark:border-slate-800/60 dark:bg-slate-900/40 dark:text-slate-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              )}
            >
              {plazas}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function ModalidadCobroSelector({
  value,
  onChange,
  disabled,
}: {
  value: ModalidadCobro;
  onChange: (modalidad: ModalidadCobro) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Modalidad de cobro">
      {OPCIONES_MODALIDAD.map(({ valor, titulo, descripcion, icono: Icono }) => {
        const activa = value === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={activa}
            disabled={disabled}
            onClick={() => onChange(valor)}
            className={cn(
              'flex flex-col items-start rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:pointer-events-none disabled:opacity-60',
              activa
                ? 'border-green-800 bg-green-50/75 ring-1 ring-green-800/20 dark:border-green-600 dark:bg-green-950/40'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            )}
          >
            <div className="flex items-center gap-2">
              <Icono
                className={cn(
                  'h-4 w-4',
                  activa ? 'text-green-800 dark:text-green-400' : 'text-slate-400'
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'text-xs font-semibold',
                  activa ? 'text-green-900 dark:text-green-300' : 'text-slate-800 dark:text-slate-200'
                )}
              >
                {titulo}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {descripcion}
            </p>
          </button>
        );
      })}
    </div>
  );
}

export function VigenciaSection({
  fechaInicio,
  fechaFin,
  tieneFechaFin,
  onToggleFechaFin,
  onChangeFechaInicio,
  onChangeFechaFin,
  errorInicio,
  errorFin,
  disabled,
}: {
  fechaInicio: string;
  fechaFin: string;
  tieneFechaFin: boolean;
  onToggleFechaFin: (activo: boolean) => void;
  onChangeFechaInicio: (val: string) => void;
  onChangeFechaFin: (val: string) => void;
  errorInicio?: string;
  errorFin?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Vigencia de la plantilla
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {tieneFechaFin ? 'Curso o temporada con cierre definido' : 'Activa de forma indefinida'}
            </p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <span>Fecha fin</span>
          <button
            type="button"
            role="switch"
            aria-checked={tieneFechaFin}
            disabled={disabled}
            onClick={() => onToggleFechaFin(!tieneFechaFin)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
              tieneFechaFin ? 'bg-green-800' : 'bg-slate-300 dark:bg-slate-700'
            )}
          >
            <span
              className={cn(
                'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                tieneFechaFin ? 'translate-x-4' : 'translate-x-0.5'
              )}
            />
          </button>
        </label>
      </div>

      <div className={cn('grid gap-3', tieneFechaFin ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1')}>
        <div className="space-y-1.5">
          <Label htmlFor="grupo-fecha-inicio">Inicio de vigencia *</Label>
          <Input
            id="grupo-fecha-inicio"
            type="date"
            value={fechaInicio}
            onChange={(e) => onChangeFechaInicio(e.target.value)}
            hasError={Boolean(errorInicio)}
            disabled={disabled}
          />
          {errorInicio && <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorInicio}</p>}
        </div>

        {tieneFechaFin && (
          <div className="space-y-1.5">
            <Label htmlFor="grupo-fecha-fin">Fin de vigencia *</Label>
            <Input
              id="grupo-fecha-fin"
              type="date"
              min={fechaInicio || undefined}
              value={fechaFin}
              onChange={(e) => onChangeFechaFin(e.target.value)}
              hasError={Boolean(errorFin)}
              disabled={disabled}
            />
            {errorFin && <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorFin}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
