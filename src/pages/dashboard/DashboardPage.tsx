import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Clock,
  Loader2,
  MapPin,
  Users,
  Wallet,
} from 'lucide-react';
import { useAlumnos } from '@/features/alumnos/hooks/useAlumnos';
import { useSesiones } from '@/features/calendario/hooks/useSesiones';
import { usePagosPendientes } from '@/features/finanzas/hooks/useFinanzas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

function obtenerFechaIsoDesplazada(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function formatearHora(hora: string): string {
  return hora.length >= 5 ? hora.slice(0, 5) : hora;
}

export function DashboardPage() {
  const navigate = useNavigate();

  const { inicioSemana, finSemana } = useMemo(
    () => ({
      inicioSemana: obtenerFechaIsoDesplazada(0),
      finSemana: obtenerFechaIsoDesplazada(7),
    }),
    []
  );

  const { data: alumnos = [], isLoading: cargandoAlumnos } = useAlumnos();
  const { data: pagosPendientes = [], isLoading: cargandoPagos } = usePagosPendientes();
  const {
    data: sesiones = [],
    isLoading: cargandoSesiones,
    isError: errorSesiones,
  } = useSesiones(inicioSemana, finSemana);

  const totalPorConciliar = useMemo(
    () => pagosPendientes.reduce((acumulado, pago) => acumulado + Number(pago.importe ?? 0), 0),
    [pagosPendientes]
  );

  const sesionesProgramadas = useMemo(
    () =>
      sesiones
        .filter((sesion) => sesion.estado === 'PROGRAMADA')
        .sort((a, b) =>
          `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`)
        ),
    [sesiones]
  );

  const hayPagosPendientes = pagosPendientes.length > 0;

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Dashboard
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Resumen diario de tu escuela de pádel, cobros pendientes y próximas clases
        </p>
      </div>

      {/* Fila Superior: KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Alumnos Activos
            </CardDescription>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            {cargandoAlumnos ? (
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            ) : (
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                {alumnos.length}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Registrados en el directorio
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pagos por Conciliar
            </CardDescription>
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                hayPagosPendientes
                  ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-500'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              )}
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            {cargandoPagos ? (
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            ) : (
              <p
                className={cn(
                  'font-display text-3xl font-bold tracking-tight tabular-nums',
                  hayPagosPendientes
                    ? 'text-amber-600 dark:text-amber-500'
                    : 'text-slate-900 dark:text-slate-50'
                )}
              >
                {formateadorEuro.format(totalPorConciliar)}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {pagosPendientes.length}{' '}
              {pagosPendientes.length === 1 ? 'pago pendiente' : 'pagos pendientes'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Clases esta semana
            </CardDescription>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            {cargandoSesiones ? (
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            ) : (
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                {sesionesProgramadas.length}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sesiones programadas (próximos 7 días)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sección Principal: Próximas Clases */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Próximas Sesiones (Próximos 7 días)</CardTitle>
            <CardDescription>
              Clases en estado programado entre {inicioSemana} y {finSemana}
            </CardDescription>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/calendario')}
            className="self-start sm:self-auto"
          >
            Ir al calendario
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {cargandoSesiones ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando próximas sesiones...</span>
            </div>
          ) : errorSesiones ? (
            <div className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al cargar las sesiones de esta semana. Inténtalo de nuevo más tarde.
            </div>
          ) : sesionesProgramadas.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              <CalendarDays
                className="h-8 w-8 text-slate-300 dark:text-slate-600"
                aria-hidden="true"
              />
              <p>No tienes sesiones programadas para los próximos 7 días.</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 text-green-800 hover:text-green-900 dark:text-green-400"
                onClick={() => navigate('/calendario')}
              >
                Generar sesiones desde la agenda
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {sesionesProgramadas.map((sesion) => {
                const nombreGrupo =
                  sesion.grupoHorarioId === null || !sesion.grupoHorarioNombre
                    ? 'Clase Suelta'
                    : sesion.grupoHorarioNombre;
                const totalApuntados = sesion.asistencias?.length ?? 0;

                return (
                  <li
                    key={sesion.id}
                    className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {nombreGrupo}
                        </span>
                        <Badge variant="warning">Programada</Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-slate-700 dark:text-slate-300">
                          <CalendarDays
                            className="h-3.5 w-3.5 text-green-800 dark:text-green-400"
                            aria-hidden="true"
                          />
                          {sesion.fecha}
                        </span>

                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          {formatearHora(sesion.horaInicio)} - {formatearHora(sesion.horaFin)}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                          {sesion.pistaNombre}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <Badge variant="secondary" className="gap-1.5 px-3 py-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                        {totalApuntados} {totalApuntados === 1 ? 'alumno' : 'alumnos'}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default DashboardPage;
