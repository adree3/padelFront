import { Clock, TrendingUp, UserCheck, Users } from 'lucide-react';
import type { MetricasGlobalesAgenda } from '@/features/agenda/utils/agendaMetrics';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export interface AgendaKpiBarProps {
  metricas: MetricasGlobalesAgenda;
  isLoading?: boolean;
}

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

export function AgendaKpiBar({ metricas, isLoading = false }: AgendaKpiBarProps) {
  const tieneHuecosConLucro = metricas.lucroCesanteSemanal > 0;
  const ocupacionRedondeada = Math.min(100, Math.max(0, metricas.tasaOcupacion));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1: Ingreso Mensual Estimado */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ingreso Mensual Est.
          </CardDescription>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-8 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formateadorEuro.format(metricas.ingresoMensualEstimado)}
            </p>
          )}
          <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {formateadorEuro.format(metricas.ingresoSemanalTotal)}/sem · base ×4 semanas
          </p>
        </CardContent>
      </Card>

      {/* KPI 2: Ocupación (%) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ocupación
          </CardDescription>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-8 w-20 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                {ocupacionRedondeada}%
              </p>
              <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {metricas.plazasOcupadas}/{metricas.capacidadTotal} plazas
              </span>
            </div>
          )}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-green-800 transition-all dark:bg-green-500"
              style={{ width: `${ocupacionRedondeada}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* KPI 3: Huecos Libres + Lucro Cesante */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Huecos Libres
          </CardDescription>
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              metricas.plazasLibres > 0
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-500'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            )}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-8 w-16 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {metricas.plazasLibres}{' '}
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {metricas.plazasLibres === 1 ? 'plaza' : 'plazas'}
              </span>
            </p>
          )}
          <p
            className={cn(
              'mt-1 text-xs font-medium tabular-nums',
              tieneHuecosConLucro
                ? 'text-amber-600 dark:text-amber-500'
                : 'text-slate-500 dark:text-slate-400'
            )}
          >
            {tieneHuecosConLucro
              ? `Ingresos sin cubrir: ${formateadorEuro.format(metricas.lucroCesanteSemanal)}/sem`
              : 'Sin ingresos sin cubrir'}
          </p>
        </CardContent>
      </Card>

      {/* KPI 4: Horas Semanales */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Horas Semanales
          </CardDescription>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-8 w-20 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {metricas.horasSemanalesMonitor} h
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Carga lectiva fija en pista
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default AgendaKpiBar;
