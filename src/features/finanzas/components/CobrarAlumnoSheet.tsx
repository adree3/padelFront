import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  Check,
  Euro,
  Info,
  Landmark,
  Loader2,
  Smartphone,
  Users,
} from 'lucide-react';
import { useAlumnos, type AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';
import { AlumnoSearchSelect } from '@/features/alumnos/components/AlumnoSearchSelect';
import {
  useCargosPendientes,
  useCobroRapido,
  usePagosPendientes,
  type MetodoPago,
} from '@/features/finanzas/hooks/useFinanzas';
import { resolverTitularPagador } from '@/features/finanzas/utils/finanzasMetrics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

export interface CobrarAlumnoSheetProps {
  isOpen: boolean;
  onClose: () => void;
  alumnoInicialId?: number | null;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const OPCIONES_METODO: {
  id: MetodoPago;
  etiqueta: string;
  icono: typeof Smartphone;
}[] = [
  { id: 'BIZUM', etiqueta: 'Bizum', icono: Smartphone },
  { id: 'EFECTIVO', etiqueta: 'Efectivo', icono: Banknote },
  { id: 'TRANSFERENCIA', etiqueta: 'Transferencia', icono: Landmark },
];

function formatearFechaCorta(fechaIso: string): string {
  const partes = fechaIso.slice(0, 10).split('-');
  if (partes.length !== 3) return fechaIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function CobrarAlumnoSheet({
  isOpen,
  onClose,
  alumnoInicialId = null,
}: CobrarAlumnoSheetProps) {
  const [alumnoSeleccionadoStr, setAlumnoSeleccionadoStr] = useState('');
  const [cargosMarcadosIds, setCargosMarcadosIds] = useState<number[]>([]);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('BIZUM');
  const [importeStr, setImporteStr] = useState('');
  const [referencia, setReferencia] = useState('');
  const [importeEditadoManual, setImporteEditadoManual] = useState(false);

  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();
  const cobroRapido = useCobroRapido();

  const alumnosPorId = useMemo(() => {
    const mapa = new Map<number, AlumnoDto>();
    for (const alumno of alumnos) {
      mapa.set(alumno.id, alumno);
    }
    return mapa;
  }, [alumnos]);

  useEffect(() => {
    if (!isOpen) return;
    setAlumnoSeleccionadoStr(alumnoInicialId ? String(alumnoInicialId) : '');
    setCargosMarcadosIds([]);
    setMetodoPago('BIZUM');
    setImporteStr('');
    setReferencia('');
    setImporteEditadoManual(false);
  }, [isOpen, alumnoInicialId]);

  const alumnoSeleccionado = useMemo(() => {
    const id = /^\d+$/.test(alumnoSeleccionadoStr) ? Number(alumnoSeleccionadoStr) : null;
    return id ? alumnosPorId.get(id) ?? null : null;
  }, [alumnoSeleccionadoStr, alumnosPorId]);

  const titularEfectivo = useMemo(
    () => (alumnoSeleccionado ? resolverTitularPagador(alumnoSeleccionado, alumnosPorId) : null),
    [alumnoSeleccionado, alumnosPorId]
  );

  const redirigidoAPagador =
    Boolean(alumnoSeleccionado && titularEfectivo && alumnoSeleccionado.id !== titularEfectivo.id);

  const { data: cargosPendientes = [], isLoading: cargandoCargos } = useCargosPendientes(
    titularEfectivo?.id ?? null
  );
  const { data: pagosPendientesGlobales = [] } = usePagosPendientes();

  const saldoDisponibleAnterior = useMemo(() => {
    if (!titularEfectivo) return 0;
    const total = pagosPendientesGlobales
      .filter(
        (p) =>
          p.alumnoId === titularEfectivo.id &&
          p.estado === 'PENDIENTE' &&
          Number(p.importeDisponible ?? 0) > 0
      )
      .reduce((acc, p) => acc + Number(p.importeDisponible ?? 0), 0);
    return Math.round(total * 100) / 100;
  }, [pagosPendientesGlobales, titularEfectivo]);

  // Premarcar todos los cargos pendientes cuando cargan para un alumno
  useEffect(() => {
    if (!isOpen || !titularEfectivo) return;
    const todosIds = cargosPendientes.map((c) => c.id);
    setCargosMarcadosIds(todosIds);
    setImporteEditadoManual(false);
  }, [isOpen, titularEfectivo?.id, cargosPendientes]);

  const sumaCargosMarcados = useMemo(() => {
    const setMarcados = new Set(cargosMarcadosIds);
    let total = 0;
    for (const cargo of cargosPendientes) {
      if (setMarcados.has(cargo.id)) {
        total += Number(cargo.importePendiente ?? 0);
      }
    }
    return Math.round(total * 100) / 100;
  }, [cargosPendientes, cargosMarcadosIds]);

  useEffect(() => {
    if (!importeEditadoManual) {
      setImporteStr(sumaCargosMarcados > 0 ? sumaCargosMarcados.toFixed(2) : '');
    }
  }, [sumaCargosMarcados, importeEditadoManual]);

  const importeNumerico = useMemo(() => {
    const val = Number(importeStr);
    return !Number.isNaN(val) && val > 0 ? Math.round(val * 100) / 100 : 0;
  }, [importeStr]);

  const sobrante = Math.max(0, Math.round((importeNumerico - sumaCargosMarcados) * 100) / 100);
  const faltanteParcial =
    importeNumerico > 0 && sumaCargosMarcados > importeNumerico
      ? Math.round((sumaCargosMarcados - importeNumerico) * 100) / 100
      : 0;

  const toggleCargo = (cargoId: number) => {
    setImporteEditadoManual(false);
    setCargosMarcadosIds((prev) =>
      prev.includes(cargoId) ? prev.filter((id) => id !== cargoId) : [...prev, cargoId]
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!titularEfectivo || importeNumerico <= 0) return;

    cobroRapido.mutate(
      {
        alumnoId: titularEfectivo.id,
        importe: importeNumerico,
        metodoPago,
        referenciaExternaBanco: referencia.trim() || null,
        cargoIds: cargosMarcadosIds.length > 0 ? cargosMarcadosIds : null,
      },
      {
        onSuccess: () => onClose(),
      }
    );
  };

  const puedeEnviar = Boolean(titularEfectivo && importeNumerico > 0 && !cobroRapido.isPending);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Cobro Rápido"
      description="Registra el ingreso y salda los cargos seleccionados en un solo paso."
      className="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* 1. Selección de alumno / titular */}
          <div className="space-y-2">
            <Label>Alumno o titular familiar *</Label>
            {alumnoInicialId && titularEfectivo ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    nombre={titularEfectivo.nombre}
                    apellidos={titularEfectivo.apellidos}
                    identificador={titularEfectivo.uuid}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {titularEfectivo.nombre} {titularEfectivo.apellidos}
                    </p>
                    <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      Saldo actual: {formateadorEuro.format(Number(titularEfectivo.saldoActual ?? 0))}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <AlumnoSearchSelect
                alumnos={alumnos}
                value={alumnoSeleccionadoStr}
                onChange={(id) => {
                  setAlumnoSeleccionadoStr(id);
                  setImporteEditadoManual(false);
                }}
                isLoading={cargandoAlumnos}
                disabled={cobroRapido.isPending}
              />
            )}

            {redirigidoAPagador && titularEfectivo && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  Unidad familiar: los cargos se liquidarán sobre el pagador habitual{' '}
                  <strong>
                    {titularEfectivo.nombre} {titularEfectivo.apellidos}
                  </strong>
                  .
                </span>
              </div>
            )}

            {saldoDisponibleAnterior > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  Este pagador ya tiene{' '}
                  <strong className="tabular-nums">
                    {formateadorEuro.format(saldoDisponibleAnterior)}
                  </strong>{' '}
                  disponibles sin conciliar de un pago anterior. Considera conciliar ese sobrante
                  antes de registrar un ingreso nuevo.
                </span>
              </div>
            )}
          </div>

          {/* 2. Cargos pendientes con checkboxes */}
          {titularEfectivo && (
            <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <Label>Cargos pendientes a saldar</Label>
                {cargosPendientes.length > 0 && (
                  <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {cargosMarcadosIds.length}/{cargosPendientes.length} ·{' '}
                    {formateadorEuro.format(sumaCargosMarcados)}
                  </span>
                )}
              </div>

              {cargandoCargos ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 py-6 text-xs text-slate-500 dark:border-slate-800">
                  <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
                  <span>Cargando cargos pendientes...</span>
                </div>
              ) : cargosPendientes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
                  Este titular no tiene cargos pendientes ahora mismo. Si registras un importe,
                  quedará disponible a cuenta para futuros cargos.
                </div>
              ) : (
                <ul className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
                  {cargosPendientes.map((cargo) => {
                    const marcado = cargosMarcadosIds.includes(cargo.id);
                    const totalOriginal = Number(cargo.importeTotal ?? 0);
                    const pendiente = Number(cargo.importePendiente ?? 0);
                    const yaPagado = Math.max(
                      0,
                      Math.round((totalOriginal - pendiente) * 100) / 100
                    );
                    const esParcial = cargo.estadoPago === 'PARCIAL' || yaPagado > 0;
                    const pctPagado =
                      totalOriginal > 0
                        ? Math.min(100, Math.round((yaPagado / totalOriginal) * 100))
                        : 0;

                    return (
                      <li key={cargo.id}>
                        <button
                          type="button"
                          disabled={cobroRapido.isPending}
                          onClick={() => toggleCargo(cargo.id)}
                          aria-pressed={marcado}
                          className={cn(
                            'flex w-full flex-col gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                            marcado
                              ? 'border-green-800/40 bg-green-50/60 dark:border-green-700/60 dark:bg-green-950/30'
                              : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={cn(
                                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                                  marcado
                                    ? 'border-green-800 bg-green-800 text-white dark:border-green-600 dark:bg-green-700'
                                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950'
                                )}
                              >
                                {marcado && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {cargo.concepto}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Calendar className="h-3 w-3" aria-hidden="true" />
                                    {formatearFechaCorta(cargo.fechaEmision)}
                                  </span>
                                  {esParcial && (
                                    <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                                      Abono parcial
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              {esParcial ? (
                                <span className="text-xs font-bold tabular-nums text-amber-700 dark:text-amber-400">
                                  Restan {formateadorEuro.format(pendiente)}
                                </span>
                              ) : (
                                <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-50">
                                  {formateadorEuro.format(pendiente)}
                                </span>
                              )}
                            </div>
                          </div>

                          {esParcial && (
                            <div className="space-y-1 pl-8">
                              <div className="flex items-center justify-between text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                                <span>
                                  Ya pagado:{' '}
                                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                                    {formateadorEuro.format(yaPagado)}
                                  </strong>{' '}
                                  de {formateadorEuro.format(totalOriginal)}
                                </span>
                                <span className="font-semibold text-amber-700 dark:text-amber-400">
                                  {pctPagado}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                                <div
                                  className="h-full rounded-full bg-amber-500 transition-all dark:bg-amber-400"
                                  style={{ width: `${pctPagado}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* 3. Método de pago en 3 pills táctiles */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Label>Método de pago *</Label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Método de pago">
              {OPCIONES_METODO.map(({ id, etiqueta, icono: Icono }) => {
                const activo = metodoPago === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    disabled={cobroRapido.isPending}
                    onClick={() => setMetodoPago(id)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800',
                      activo
                        ? 'border-green-800 bg-green-800 text-white shadow-sm dark:border-green-600 dark:bg-green-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    )}
                  >
                    <Icono className="h-4 w-4" aria-hidden="true" />
                    <span>{etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Importe editable + aviso de sobrante / parcial */}
          <div className="space-y-2">
            <Label htmlFor="cobro-rapido-importe">Importe recibido (€) *</Label>
            <div className="relative">
              <Euro
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="cobro-rapido-importe"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="45.00"
                value={importeStr}
                onChange={(e) => {
                  setImporteEditadoManual(true);
                  setImporteStr(e.target.value);
                }}
                disabled={cobroRapido.isPending}
                className="pl-9 text-base font-semibold tabular-nums"
              />
            </div>

            {sobrante > 0 && importeNumerico > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-300">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
                <span>
                  Sobrante de{' '}
                  <strong className="tabular-nums">{formateadorEuro.format(sobrante)}</strong>{' '}
                  quedará disponible a cuenta.
                </span>
              </div>
            )}

            {faltanteParcial > 0 && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Abono parcial: quedarán{' '}
                <span className="tabular-nums">{formateadorEuro.format(faltanteParcial)}</span>{' '}
                pendientes en los cargos marcados.
              </p>
            )}
          </div>

          {/* 5. Referencia opcional */}
          <div className="space-y-1.5">
            <Label htmlFor="cobro-rapido-ref" className="text-slate-500">
              Referencia bancaria / Bizum (opcional)
            </Label>
            <Input
              id="cobro-rapido-ref"
              placeholder="Ej. BIZ-2026-0412"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              disabled={cobroRapido.isPending}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={cobroRapido.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={cobroRapido.isPending}
            disabled={!puedeEnviar}
            className="min-w-[190px]"
          >
            {cobroRapido.isPending
              ? 'Procesando...'
              : importeNumerico > 0
                ? `Cobrar y Conciliar ${formateadorEuro.format(importeNumerico)}`
                : 'Cobrar y Conciliar'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export default CobrarAlumnoSheet;
