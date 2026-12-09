import { useMemo } from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import {
  useBolsaRecuperaciones,
  type EstadoBolsaRecuperacion,
} from '@/features/operativa/hooks/useOperativa';
import { useGrupos } from '@/features/agenda/hooks/useGrupos';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

export interface AlumnoAgendaTabProps {
  alumnoId: number;
}

const DIAS_SEMANA: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

const ETIQUETA_ESTADO_BOLSA: Record<EstadoBolsaRecuperacion, string> = {
  PENDIENTE: 'Pendiente',
  CONSUMIDA: 'Consumida',
  CADUCADA: 'Caducada',
  ANULADA: 'Anulada',
};

const VARIANTE_ESTADO_BOLSA: Record<EstadoBolsaRecuperacion, BadgeVariant> = {
  PENDIENTE: 'warning',
  CONSUMIDA: 'success',
  CADUCADA: 'destructive',
  ANULADA: 'secondary',
};

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

function formatearFechaCorta(fechaIso?: string | null): string {
  if (!fechaIso) return 'Sin fecha';
  const [anio, mes, dia] = fechaIso.slice(0, 10).split('-');
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fechaIso;
}

export function AlumnoAgendaTab({ alumnoId }: AlumnoAgendaTabProps) {
  const { data: bolsas = [], isLoading: cargandoBolsas } = useBolsaRecuperaciones(alumnoId, true);
  const { data: todosGrupos = [], isLoading: cargandoGrupos } = useGrupos();

  const gruposDelAlumno = useMemo(
    () =>
      todosGrupos
        .map((grupo) => {
          const asignacion = (grupo.alumnosFijos ?? []).find((f) => f.alumnoId === alumnoId);
          return asignacion ? { grupo, asignacion } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort(
          (a, b) =>
            a.grupo.diaSemana - b.grupo.diaSemana ||
            a.grupo.horaInicio.localeCompare(b.grupo.horaInicio)
        ),
    [todosGrupos, alumnoId]
  );

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Izquierda: Bolsa de Recuperaciones */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <RefreshCw className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Bolsa de recuperaciones
          </CardTitle>
          <CardDescription>
            Historial de derechos por falta con aviso y su fecha de caducidad
          </CardDescription>
        </CardHeader>

        <CardContent>
          {cargandoBolsas ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando recuperaciones...</span>
            </div>
          ) : bolsas.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
              Este alumno no tiene recuperaciones registradas.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {bolsas.map((bolsa) => {
                const esConsumida = bolsa.estado === 'CONSUMIDA';
                return (
                  <li
                    key={bolsa.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Falta del {formatearFechaCorta(bolsa.fechaSesionOrigen)}
                      </p>
                      {esConsumida ? (
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-green-800 dark:text-green-400">
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {bolsa.fechaSesionConsumo
                            ? `Recuperada en sesión del ${formatearFechaCorta(bolsa.fechaSesionConsumo)}`
                            : 'Recuperación consumida'}
                        </p>
                      ) : (
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <CalendarClock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                          {bolsa.fechaCaducidad
                            ? `Caduca el ${formatearFechaCorta(bolsa.fechaCaducidad)}`
                            : 'Sin caducidad'}
                        </p>
                      )}
                    </div>

                    <Badge variant={VARIANTE_ESTADO_BOLSA[bolsa.estado]} className="shrink-0">
                      {ETIQUETA_ESTADO_BOLSA[bolsa.estado]}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Derecha: Grupos Fijos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Grupos fijos asignados ({gruposDelAlumno.length})
          </CardTitle>
          <CardDescription>
            Plazas semanales recurrentes y fecha de incorporación
          </CardDescription>
        </CardHeader>

        <CardContent>
          {cargandoGrupos ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando grupos fijos...</span>
            </div>
          ) : gruposDelAlumno.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
              Este alumno no está asignado a ningún grupo horario fijo.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {gruposDelAlumno.map(({ grupo, asignacion }) => (
                <li
                  key={asignacion.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {grupo.nombreGrupo}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-green-800 dark:text-green-400">
                          {DIAS_SEMANA[grupo.diaSemana] ?? `Día ${grupo.diaSemana}`}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          {grupo.horaInicio.slice(0, 5)} - {grupo.horaFin.slice(0, 5)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {grupo.pistaNombre}
                        </span>
                      </div>
                    </div>

                    <Badge variant="default" className="shrink-0">
                      Plaza #{asignacion.posicionPista}
                    </Badge>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span>
                      Incorporación:{' '}
                      <strong className="tabular-nums text-slate-700 dark:text-slate-300">
                        {formatearFechaCorta(asignacion.fechaInicio ?? grupo.fechaInicioVigencia)}
                      </strong>
                    </span>
                    <span className="tabular-nums">
                      {asignacion.precioPersonalizado !== null
                        ? `Tarifa pers.: ${formateadorEuro.format(Number(asignacion.precioPersonalizado))}`
                        : `Ref.: ${formateadorEuro.format(Number(grupo.precioReferencia ?? 0))}`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AlumnoAgendaTab;
