import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface AlumnoDetailSkeletonProps {
  onVolver: () => void;
}

const KPI_LABELS = [
  'Saldo actual',
  'Bolsa de recuperaciones',
  'Grupos fijos',
  'Bonos activos',
];

export function AlumnoDetailSkeleton({ onVolver }: AlumnoDetailSkeletonProps) {
  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <button
        type="button"
        onClick={onVolver}
        className="group inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-slate-100"
      >
        <ArrowLeft
          className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        <span>Volver</span>
      </button>

      {/* Cabecera skeleton */}
      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2.5">
              <div className="h-6 w-52 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="flex items-center gap-2">
                <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
                <div className="h-5 w-24 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-10 w-36 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </Card>

      {/* KPIs skeleton con etiquetas fijas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_LABELS.map((label) => (
          <Card key={label} className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            <div className="mt-3 h-7 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
            <div className="mt-2 h-3.5 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </Card>
        ))}
      </div>

      {/* Contenido Resumen skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Información del alumno
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2 rounded-lg bg-slate-50/70 p-3 dark:bg-slate-800/40">
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Facturación familiar
          </p>
          <div className="mt-5 space-y-3">
            <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </Card>
      </div>
    </div>
  );
}

export default AlumnoDetailSkeleton;
