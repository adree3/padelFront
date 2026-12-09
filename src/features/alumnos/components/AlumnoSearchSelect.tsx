import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import type { AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/cn';

export interface AlumnoSearchSelectProps {
  alumnos: AlumnoDto[];
  value: string;
  onChange: (alumnoId: string) => void;
  excluirIds?: number[];
  deshabilitadosMotivo?: Record<number, string>;
  isLoading?: boolean;
  disabled?: boolean;
  hasError?: boolean;
  placeholder?: string;
}

function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function AlumnoSearchSelect({
  alumnos,
  value,
  onChange,
  excluirIds = [],
  deshabilitadosMotivo,
  isLoading = false,
  disabled = false,
  hasError = false,
  placeholder = 'Buscar alumno por nombre, apellidos o DNI...',
}: AlumnoSearchSelectProps) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputBusquedaRef = useRef<HTMLInputElement>(null);

  const excluidosSet = useMemo(() => new Set(excluirIds), [excluirIds]);

  const alumnoSeleccionado = useMemo(
    () => alumnos.find((a) => String(a.id) === value) ?? null,
    [alumnos, value]
  );

  const alumnosFiltrados = useMemo(() => {
    const disponibles = alumnos.filter((a) => !excluidosSet.has(a.id));
    const termino = normalizarBusqueda(busqueda);
    const coincidentes = !termino
      ? disponibles
      : disponibles.filter((alumno) => {
          const nombreCompleto = normalizarBusqueda(`${alumno.nombre} ${alumno.apellidos}`);
          const apodo = alumno.apodo ? normalizarBusqueda(alumno.apodo) : '';
          const dni = alumno.dni ? normalizarBusqueda(alumno.dni) : '';
          return (
            nombreCompleto.includes(termino) ||
            apodo.includes(termino) ||
            dni.includes(termino)
          );
        });

    if (!deshabilitadosMotivo) return coincidentes;

    // Mostrar los seleccionables primero y los ya registrados al final
    return [...coincidentes].sort((a, b) => {
      const aDeshab = Boolean(deshabilitadosMotivo[a.id]);
      const bDeshab = Boolean(deshabilitadosMotivo[b.id]);
      if (aDeshab === bDeshab) return 0;
      return aDeshab ? 1 : -1;
    });
  }, [alumnos, excluidosSet, busqueda, deshabilitadosMotivo]);

  useEffect(() => {
    if (!abierto) return;

    inputBusquedaRef.current?.focus();

    const handleClickFuera = (event: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(event.target as Node)) {
        setAbierto(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setAbierto(false);
      }
    };

    document.addEventListener('mousedown', handleClickFuera);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickFuera);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [abierto]);

  const handleSeleccionar = (id: number) => {
    onChange(String(id));
    setBusqueda('');
    setAbierto(false);
  };

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        disabled={disabled || isLoading}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        onClick={() => setAbierto((prev) => !prev)}
        className={cn(
          'flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 dark:bg-slate-950',
          hasError
            ? 'border-red-500 focus-visible:ring-red-600'
            : abierto
              ? 'border-green-800 ring-2 ring-green-800/20 dark:border-green-600'
              : 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600'
        )}
      >
        {alumnoSeleccionado ? (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar
              nombre={alumnoSeleccionado.nombre}
              apellidos={alumnoSeleccionado.apellidos}
              identificador={alumnoSeleccionado.uuid}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {alumnoSeleccionado.nombre} {alumnoSeleccionado.apellidos}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {[
                  alumnoSeleccionado.dni ? `DNI ${alumnoSeleccionado.dni}` : null,
                  alumnoSeleccionado.nivelJuego ? `Nivel ${alumnoSeleccionado.nivelJuego}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Sin DNI ni nivel'}
              </p>
            </div>
          </div>
        ) : (
          <span className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isLoading ? 'Cargando alumnos...' : placeholder}
            </span>
          </span>
        )}

        <div className="flex shrink-0 items-center gap-1">
          {alumnoSeleccionado && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Limpiar selección"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setBusqueda('');
              }}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-slate-400 transition-transform',
              abierto && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {abierto && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Barra de búsqueda */}
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              ref={inputBusquedaRef}
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Escribe nombre, apellidos o DNI..."
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                aria-label="Borrar búsqueda"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Resultados */}
          <ul className="max-h-60 overflow-y-auto p-1.5">
            {alumnosFiltrados.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {busqueda.trim()
                  ? `No se encontraron alumnos para «${busqueda.trim()}»`
                  : 'No quedan alumnos disponibles para asignar'}
              </li>
            ) : (
              alumnosFiltrados.map((alumno) => {
                const seleccionado = String(alumno.id) === value;
                const motivoDeshabilitado = deshabilitadosMotivo?.[alumno.id];
                const estaDeshabilitado = Boolean(motivoDeshabilitado);
                return (
                  <li key={alumno.uuid}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={seleccionado}
                      aria-disabled={estaDeshabilitado}
                      disabled={estaDeshabilitado}
                      onClick={() => !estaDeshabilitado && handleSeleccionar(alumno.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                        estaDeshabilitado
                          ? 'cursor-not-allowed opacity-55'
                          : seleccionado
                            ? 'bg-green-50 text-green-900 dark:bg-green-950/60 dark:text-green-200'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          nombre={alumno.nombre}
                          apellidos={alumno.apellidos}
                          identificador={alumno.uuid}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {alumno.nombre} {alumno.apellidos}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {motivoDeshabilitado ? (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                {motivoDeshabilitado}
                              </span>
                            ) : (
                              <>
                                {alumno.dni && (
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {alumno.dni}
                                  </span>
                                )}
                                {alumno.nivelJuego && <span>Nivel {alumno.nivelJuego}</span>}
                                {alumno.apodo && <span>“{alumno.apodo}”</span>}
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {seleccionado && !estaDeshabilitado && (
                        <Check
                          className="h-4 w-4 shrink-0 text-green-800 dark:text-green-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default AlumnoSearchSelect;
