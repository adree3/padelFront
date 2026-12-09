import { AlertTriangle, ArrowRightLeft, TrendingUp, Wallet } from 'lucide-react';
import type { ResumenFinanzasDto } from '@/features/finanzas/hooks/useFinanzas';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export interface FinanzasKpiBarProps {
  resumen?: ResumenFinanzasDto;
  isLoading?: boolean;
  etiquetaMes?: string;
}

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

function obtenerNombreMesSolo(etiquetaMes?: string, mesIso?: string): string {
  if (etiquetaMes) {
    return etiquetaMes.split(' ')[0] ?? etiquetaMes;
  }
  if (mesIso && /^\d{4}-\d{2}$/.test(mesIso)) {
    const idx = Number(mesIso.split('-')[1]) - 1;
    return NOMBRES_MESES[idx] ?? mesIso;
  }
  return 'este mes';
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const formateadorCorto = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function FinanzasKpiBar({
  resumen,
  isLoading = false,
  etiquetaMes,
}: FinanzasKpiBarProps) {
  const nombreMes = obtenerNombreMesSolo(etiquetaMes, resumen?.mes);
  const cobradoTotal = Number(resumen?.cobradoMesTotal ?? 0);
  const cobradoBizum = Number(resumen?.cobradoBizum ?? 0);
  const cobradoTransferencia = Number(resumen?.cobradoTransferencia ?? 0);
  const cobradoEfectivo = Number(resumen?.cobradoEfectivo ?? 0);

  const pendienteTotal = Number(resumen?.pendienteCobroTotal ?? 0);
  const alumnosDeuda = resumen?.alumnosConDeudaCount ?? 0;

  const porConciliarTotal = Number(resumen?.porConciliarTotal ?? 0);

  const morosidadImporte = Number(resumen?.morosidadMas30DiasImporte ?? 0);
  const morosidadCount = resumen?.morosidadMas30DiasCount ?? 0;
  const tieneMorosidad = morosidadImporte > 0 || morosidadCount > 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1: Cobrado en el mes seleccionado */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {nombreMes === 'este mes' ? 'Cobrado este mes' : `Cobrado en ${nombreMes}`}
          </CardDescription>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && !resumen ? (
            <div className="h-8 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formateadorEuro.format(cobradoTotal)}
            </p>
          )}
          <p className="mt-1 truncate text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Bizum {formateadorCorto.format(cobradoBizum)} · Transf.{' '}
            {formateadorCorto.format(cobradoTransferencia)} · Efec.{' '}
            {formateadorCorto.format(cobradoEfectivo)}
          </p>
        </CardContent>
      </Card>

      {/* KPI 2: Pendiente de cobro */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pendiente de cobro
            </CardDescription>
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              Saldo actual acumulado
            </span>
          </div>
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              pendienteTotal > 0
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-500'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            )}
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && !resumen ? (
            <div className="h-8 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formateadorEuro.format(pendienteTotal)}
            </p>
          )}
          <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {alumnosDeuda === 0
              ? 'Sin deudas pendientes'
              : `${alumnosDeuda} ${alumnosDeuda === 1 ? 'titular con deuda' : 'titulares / familias con deuda'}`}
          </p>
        </CardContent>
      </Card>

      {/* KPI 3: Por conciliar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Por conciliar
            </CardDescription>
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              Saldo actual a cuenta
            </span>
          </div>
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              porConciliarTotal > 0
                ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            )}
          >
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && !resumen ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formateadorEuro.format(porConciliarTotal)}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {porConciliarTotal > 0
              ? 'Ingresos recibidos pendientes de asignar'
              : 'Todos los ingresos conciliados'}
          </p>
        </CardContent>
      </Card>

      {/* KPI 4: Morosidad (+30 días) */}
      <Card
        className={cn(
          tieneMorosidad && 'border-red-200/80 dark:border-red-900/50'
        )}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Morosidad (+30 días)
            </CardDescription>
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              Acumulado vigente
            </span>
          </div>
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              tieneMorosidad
                ? 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                : 'bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400'
            )}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && !resumen ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p
              className={cn(
                'font-display text-2xl font-bold tracking-tight tabular-nums',
                tieneMorosidad
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-50'
              )}
            >
              {formateadorEuro.format(morosidadImporte)}
            </p>
          )}
          <p
            className={cn(
              'mt-1 text-xs font-medium tabular-nums',
              tieneMorosidad
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
            )}
          >
            {morosidadCount === 0
              ? 'Sin cargos vencidos >30 días'
              : `${morosidadCount} ${morosidadCount === 1 ? 'cargo vencido' : 'cargos vencidos'}`}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default FinanzasKpiBar;
