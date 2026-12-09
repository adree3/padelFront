import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  History,
  Plus,
  ReceiptText,
  Wallet,
  Zap,
} from 'lucide-react';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import {
  usePagosPendientes,
  useResumenFinanzas,
  type MetodoPago,
  type PagoDto,
} from '@/features/finanzas/hooks/useFinanzas';
import {
  agruparDeudoresPorUnidadFamiliar,
  obtenerMesIso,
} from '@/features/finanzas/utils/finanzasMetrics';
import { FinanzasKpiBar } from '@/features/finanzas/components/FinanzasKpiBar';
import { CobrosYDeudasTab } from '@/features/finanzas/components/CobrosYDeudasTab';
import { HistoricoCobrosTab } from '@/features/finanzas/components/HistoricoCobrosTab';
import { CargosEmitidosTab } from '@/features/finanzas/components/CargosEmitidosTab';
import { CobrarAlumnoSheet } from '@/features/finanzas/components/CobrarAlumnoSheet';
import { FacturarMesSheet } from '@/features/finanzas/components/FacturarMesSheet';
import { NuevoCargoSheet } from '@/features/finanzas/components/NuevoCargoSheet';
import { RegistrarPagoSheet } from '@/features/finanzas/components/RegistrarPagoSheet';
import { ConciliarPagoSheet } from '@/features/finanzas/components/ConciliarPagoSheet';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type TabFinanzas = 'cobros' | 'historico' | 'cargos';

const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const ETIQUETA_METODO: Record<MetodoPago, string> = {
  BIZUM: 'Bizum',
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
};

function desplazarMesIso(mesIso: string, deltaMeses: number): string {
  const [anioStr, mesStr] = mesIso.split('-');
  const fecha = new Date(Number(anioStr), Number(mesStr) - 1 + deltaMeses, 1);
  return obtenerMesIso(fecha);
}

function formatearMesEtiqueta(mesIso: string): string {
  const [anioStr, mesStr] = mesIso.split('-');
  const mesIdx = Number(mesStr) - 1;
  return `${NOMBRES_MESES[mesIdx] ?? mesStr} ${anioStr}`;
}

function obtenerRangoMesIso(mesIso: string): { desde: string; hasta: string } {
  const [anioStr, mesStr] = mesIso.split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const ultimoDia = new Date(anio, mes, 0).getDate();
  return {
    desde: `${anioStr}-${mesStr}-01`,
    hasta: `${anioStr}-${mesStr}-${String(ultimoDia).padStart(2, '0')}`,
  };
}

export function FinanzasPage() {
  const [tabActiva, setTabActiva] = useState<TabFinanzas>('cobros');
  const [mesActivo, setMesActivo] = useState<string>(() => obtenerMesIso());

  const [isCobroRapidoOpen, setIsCobroRapidoOpen] = useState(false);
  const [cobroAlumnoInicialId, setCobroAlumnoInicialId] = useState<number | null>(null);
  const [isNuevoCargoOpen, setIsNuevoCargoOpen] = useState(false);
  const [isFacturarMesOpen, setIsFacturarMesOpen] = useState(false);
  const [isRegistrarPagoOpen, setIsRegistrarPagoOpen] = useState(false);
  const [pagoParaConciliar, setPagoParaConciliar] = useState<PagoDto | null>(null);

  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();
  const { data: resumen, isLoading: cargandoResumen } = useResumenFinanzas(mesActivo);
  const {
    data: pagosPendientes = [],
    isLoading: cargandoPagosPendientes,
    isError: errorPagosPendientes,
  } = usePagosPendientes();

  const deudores = useMemo(() => agruparDeudoresPorUnidadFamiliar(alumnos), [alumnos]);
  const rangoMes = useMemo(() => obtenerRangoMesIso(mesActivo), [mesActivo]);
  const etiquetaMes = useMemo(() => formatearMesEtiqueta(mesActivo), [mesActivo]);

  const handleAbrirCobroRapido = (titularId: number | null = null) => {
    setCobroAlumnoInicialId(titularId);
    setIsCobroRapidoOpen(true);
  };

  const handleCerrarCobroRapido = () => {
    setIsCobroRapidoOpen(false);
    setCobroAlumnoInicialId(null);
  };

  const tabs: { id: TabFinanzas; etiqueta: string; icono: typeof Wallet; badge?: number }[] = [
    {
      id: 'cobros',
      etiqueta: 'Cobros y Deudas',
      icono: Wallet,
      badge: deudores.length + pagosPendientes.length,
    },
    { id: 'historico', etiqueta: 'Histórico de Cobros', icono: History },
    { id: 'cargos', etiqueta: 'Cargos Emitidos', icono: ReceiptText },
  ];

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      {/* Cabecera + selector de mes + acciones principales */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Finanzas y Caja
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Control mensual de cobros, saldos familiares y conciliación rápida
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Selector de mes compacto */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Mes anterior"
              onClick={() => setMesActivo((prev) => desplazarMesIso(prev, -1))}
              className="h-7 w-7 p-0 text-slate-600 dark:text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="min-w-[122px] text-center font-display text-xs font-semibold capitalize text-slate-800 dark:text-slate-100">
              {etiquetaMes}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Mes siguiente"
              onClick={() => setMesActivo((prev) => desplazarMesIso(prev, 1))}
              className="h-7 w-7 p-0 text-slate-600 dark:text-slate-300"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <Button variant="outline" onClick={() => setIsFacturarMesOpen(true)}>
            <CalendarCheck2
              className="h-4 w-4 text-green-800 dark:text-green-400"
              aria-hidden="true"
            />
            Facturar Mes
          </Button>

          <Button variant="outline" onClick={() => setIsNuevoCargoOpen(true)}>
            <Plus className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Nuevo Cargo
          </Button>

          <Button variant="primary" onClick={() => handleAbrirCobroRapido(null)}>
            <Zap className="h-4 w-4" aria-hidden="true" />
            Cobro Rápido
          </Button>
        </div>
      </div>

      {/* Banda de 4 KPIs */}
      <FinanzasKpiBar resumen={resumen} isLoading={cargandoResumen} etiquetaMes={etiquetaMes} />

      {/* Navegación de 3 pestañas */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav
          className="-mb-px flex gap-1 overflow-x-auto sm:gap-2"
          role="tablist"
          aria-label="Secciones de finanzas"
        >
          {tabs.map(({ id, etiqueta, icono: Icono, badge }) => {
            const activa = tabActiva === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => setTabActiva(id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  activa
                    ? 'border-green-800 text-green-900 dark:border-green-500 dark:text-green-400'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Icono className="h-4 w-4" aria-hidden="true" />
                <span>{etiqueta}</span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                      activa
                        ? 'bg-green-100 text-green-900 dark:bg-green-950/70 dark:text-green-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contenido de pestaña activa */}
      {tabActiva === 'cobros' && (
        <CobrosYDeudasTab
          deudores={deudores}
          cargandoDeudores={cargandoAlumnos}
          pagosPendientes={pagosPendientes}
          cargandoPagos={cargandoPagosPendientes}
          errorPagos={errorPagosPendientes}
          onCobrarTitular={(titularId) => handleAbrirCobroRapido(titularId)}
          onConciliarPago={(pago) => setPagoParaConciliar(pago)}
          onAbrirRegistrarPagoSinAsignar={() => setIsRegistrarPagoOpen(true)}
        />
      )}

      {tabActiva === 'historico' && (
        <HistoricoCobrosTab
          desde={rangoMes.desde}
          hasta={rangoMes.hasta}
          etiquetaMes={etiquetaMes}
        />
      )}

      {tabActiva === 'cargos' && (
        <CargosEmitidosTab
          onCobrarTitular={(titularId) => handleAbrirCobroRapido(titularId)}
        />
      )}

      {/* Sheets operativos */}
      <CobrarAlumnoSheet
        isOpen={isCobroRapidoOpen}
        onClose={handleCerrarCobroRapido}
        alumnoInicialId={cobroAlumnoInicialId}
      />

      <NuevoCargoSheet
        isOpen={isNuevoCargoOpen}
        onClose={() => setIsNuevoCargoOpen(false)}
      />

      <FacturarMesSheet
        isOpen={isFacturarMesOpen}
        onClose={() => setIsFacturarMesOpen(false)}
        mesInicial={mesActivo}
      />

      <RegistrarPagoSheet
        isOpen={isRegistrarPagoOpen}
        onClose={() => setIsRegistrarPagoOpen(false)}
      />

      <ConciliarPagoSheet
        isOpen={Boolean(pagoParaConciliar)}
        onClose={() => setPagoParaConciliar(null)}
        pagoId={pagoParaConciliar?.id ?? 0}
        importeDisponible={Number(
          pagoParaConciliar?.importeDisponible ?? pagoParaConciliar?.importe ?? 0
        )}
        alumnoIdInicial={pagoParaConciliar?.alumnoId ?? null}
        pagoResumen={
          pagoParaConciliar
            ? `${ETIQUETA_METODO[pagoParaConciliar.metodoPago]} · ${pagoParaConciliar.fechaPago.replace('T', ' ').slice(0, 16)}`
            : undefined
        }
      />
    </div>
  );
}

export default FinanzasPage;
