import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  CreditCard,
  IdCard,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Ticket,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAlumno,
  useAlumnos,
  type ModalidadPago,
} from '@/features/alumnos/hooks/useAlumnos';
import { useSuscripciones } from '@/features/alumnos/hooks/useSuscripciones';
import { AlumnoDetailSkeleton } from '@/features/alumnos/components/AlumnoDetailSkeleton';
import { AlumnoFormSheet } from '@/features/alumnos/components/AlumnoFormSheet';
import { AlumnoAgendaTab } from '@/features/alumnos/components/AlumnoAgendaTab';
import { AlumnoFinanzasTab } from '@/features/alumnos/components/AlumnoFinanzasTab';
import { AsignarSuscripcionSheet } from '@/features/alumnos/components/AsignarSuscripcionSheet';
import { CobrarAlumnoSheet } from '@/features/finanzas/components/CobrarAlumnoSheet';
import { NuevoCargoSheet } from '@/features/finanzas/components/NuevoCargoSheet';
import { useGrupos } from '@/features/agenda/hooks/useGrupos';
import { useBolsaRecuperaciones } from '@/features/operativa/hooks/useOperativa';
import { useCargosPendientes } from '@/features/finanzas/hooks/useFinanzas';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

type TabAlumno = 'resumen' | 'agenda' | 'finanzas';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const formateadorFecha = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function formatearFechaAlta(fecha?: string | null): string {
  if (!fecha) return 'No disponible';
  const parsed = new Date(fecha);
  return Number.isNaN(parsed.getTime()) ? 'No disponible' : formateadorFecha.format(parsed);
}

const ETIQUETA_MODALIDAD: Record<ModalidadPago, string> = {
  POR_CLASE: 'Por clase',
  CUOTA_MENSUAL: 'Cuota mensual',
  BONO: 'Bono de clases',
};

const TABS: { id: TabAlumno; etiqueta: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen' },
  { id: 'agenda', etiqueta: 'Agenda' },
  { id: 'finanzas', etiqueta: 'Finanzas' },
];

export function AlumnoDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<TabAlumno>('resumen');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAsignarBonoOpen, setIsAsignarBonoOpen] = useState(false);
  const [isNuevoCargoOpen, setIsNuevoCargoOpen] = useState(false);
  const [cobrarTitularId, setCobrarTitularId] = useState<number | null>(null);
  const [uuidCopiado, setUuidCopiado] = useState(false);

  const handleVolver = () => {
    const state = location.state as { from?: string } | null;
    if (state?.from) {
      navigate(state.from);
      return;
    }
    const historyState = window.history.state as { idx?: number } | null;
    if (typeof historyState?.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
      return;
    }
    navigate('/alumnos');
  };

  const { data: alumno, isLoading, isError } = useAlumno(uuid);
  const alumnoId = alumno?.id ?? 0;

  const { data: todosAlumnos = [] } = useAlumnos();
  const { data: cargosPendientes = [], isLoading: cargandoCargos } = useCargosPendientes(alumnoId);
  const { data: bolsaRecuperaciones = [], isLoading: cargandoBolsa } =
    useBolsaRecuperaciones(alumnoId);
  const { data: todosGrupos = [], isLoading: cargandoGrupos } = useGrupos();
  const { data: suscripciones = [], isLoading: cargandoSuscripciones } =
    useSuscripciones(alumnoId);

  const gruposDelAlumno = useMemo(
    () =>
      alumnoId > 0
        ? todosGrupos.filter((grupo) =>
            (grupo.alumnosFijos ?? []).some((fijo) => fijo.alumnoId === alumnoId)
          )
        : [],
    [todosGrupos, alumnoId]
  );

  const resumenBonosActivos = useMemo(() => {
    const bonos = suscripciones.filter(
      (sub) => sub.estado === 'ACTIVO' && sub.tipo === 'BONO' && sub.clasesTotalesBono !== null
    );
    if (bonos.length === 0) return null;
    const restantes = bonos.reduce((acc, sub) => acc + (sub.clasesRestantesBono ?? 0), 0);
    const totales = bonos.reduce((acc, sub) => acc + (sub.clasesTotalesBono ?? 0), 0);
    const libresReales = bonos.reduce(
      (acc, sub) => acc + (sub.creditosDisponiblesReales ?? sub.clasesRestantesBono ?? 0),
      0
    );
    return {
      count: bonos.length,
      restantes,
      totales,
      libresReales,
      etiqueta: bonos.length === 1 ? bonos[0].servicioNombre : `${bonos.length} bonos activos`,
    };
  }, [suscripciones]);

  const responsablePago = useMemo(
    () =>
      alumno?.responsablePagoId
        ? todosAlumnos.find((item) => item.id === alumno.responsablePagoId) ?? null
        : null,
    [alumno?.responsablePagoId, todosAlumnos]
  );

  const alumnosDependientes = useMemo(
    () =>
      alumnoId > 0 ? todosAlumnos.filter((item) => item.responsablePagoId === alumnoId) : [],
    [todosAlumnos, alumnoId]
  );

  const handleCopiarUuid = async () => {
    if (!alumno?.uuid) return;
    try {
      await navigator.clipboard.writeText(alumno.uuid);
      setUuidCopiado(true);
      toast.success('UUID copiado al portapapeles');
      window.setTimeout(() => setUuidCopiado(false), 1800);
    } catch {
      toast.error('No se pudo copiar el UUID');
    }
  };

  if (isLoading && !alumno) {
    return <AlumnoDetailSkeleton onVolver={handleVolver} />;
  }

  if (isError || !alumno) {
    return (
      <div className="w-full max-w-[1600px] space-y-4">
        <button
          type="button"
          onClick={handleVolver}
          className="group inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-slate-100"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>Volver</span>
        </button>
        <Card className="p-8 text-center text-sm text-red-600 dark:text-red-400">
          No se encontró el alumno solicitado o no tienes permisos para visualizarlo.
        </Card>
      </div>
    );
  }

  const saldo = Number(alumno.saldoActual ?? 0);
  const saldoFamiliar =
    saldo + alumnosDependientes.reduce((acc, dep) => acc + Number(dep.saldoActual ?? 0), 0);
  const recuperacionesPendientes = bolsaRecuperaciones.length;

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      {/* Navegación superior */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleVolver}
          className="group inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-slate-100"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>Volver</span>
        </button>
      </div>

      {/* Hero Card de Cabecera */}
      <Card className="overflow-hidden hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <Avatar
              nombre={alumno.nombre}
              apellidos={alumno.apellidos}
              identificador={alumno.uuid}
              size="lg"
              className="h-14 w-14 text-lg"
            />
            <div className="min-w-0 space-y-2.5">
              {/* Nombre + apodo + UUID recortado */}
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  {alumno.nombre} {alumno.apellidos}
                </h1>
                {alumno.apodo && (
                  <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
                    “{alumno.apodo}”
                  </span>
                )}
                <Tooltip
                  content={
                    uuidCopiado ? 'UUID copiado' : `UUID: ${alumno.uuid} · Clic para copiar`
                  }
                >
                  <button
                    type="button"
                    onClick={handleCopiarUuid}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500 transition-colors hover:border-green-800/30 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:text-green-400"
                  >
                    <span>{alumno.uuid.slice(0, 8)}</span>
                    {uuidCopiado ? (
                      <Check className="h-3 w-3 text-green-700 dark:text-green-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-60" aria-hidden="true" />
                    )}
                  </button>
                </Tooltip>
              </div>

              {/* Dos filas diferenciadas de chips */}
              <div className="space-y-1.5">
                {(alumno.nivelJuego || alumno.modalidadPagoDefecto) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {alumno.nivelJuego && <Badge variant="secondary">Nivel {alumno.nivelJuego}</Badge>}
                    {alumno.modalidadPagoDefecto && (
                      <Badge variant="default">
                        {ETIQUETA_MODALIDAD[alumno.modalidadPagoDefecto]}
                      </Badge>
                    )}
                  </div>
                )}

                {(alumno.telefono || alumno.email) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {alumno.telefono && (
                      <a
                        href={`tel:${alumno.telefono}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:border-green-800/30 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        <span className="tabular-nums">{alumno.telefono}</span>
                      </a>
                    )}
                    {alumno.email && (
                      <a
                        href={`mailto:${alumno.email}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:border-green-800/30 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        <span>{alumno.email}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button type="button" variant="ghost" onClick={() => setIsEditOpen(true)}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Editar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAsignarBonoOpen(true)}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              Asignar Bono / Cuota
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsNuevoCargoOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo Cargo
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() =>
                setCobrarTitularId(responsablePago?.id ?? alumno.responsablePagoId ?? alumno.id)
              }
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Registrar Pago
            </Button>
          </div>
        </div>

        {/* Pestañas integradas estilo underline */}
        <div
          role="tablist"
          aria-label="Secciones de la ficha del alumno"
          className="flex gap-6 border-t border-slate-100 px-6 dark:border-slate-800"
        >
          {TABS.map((tab) => {
            const activa = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative inline-flex items-center gap-2 py-3.5 text-sm font-medium transition-colors',
                  activa
                    ? 'font-semibold text-green-900 dark:text-green-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <span>{tab.etiqueta}</span>
                {tab.id === 'finanzas' && cargosPendientes.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-400">
                    {cargosPendientes.length}
                  </span>
                )}
                {activa && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-green-800 dark:bg-green-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Banda KPI (4 Cards con skeletons suaves en queries secundarias) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Saldo actual
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            className={cn(
              'mt-3 font-display text-2xl font-bold tabular-nums',
              saldo < 0 ? 'text-amber-600 dark:text-amber-500' : 'text-slate-900 dark:text-slate-50'
            )}
          >
            {formateadorEuro.format(saldo)}
          </p>
          {cargandoCargos ? (
            <div className="mt-1.5 h-3.5 w-28 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          ) : (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {cargosPendientes.length}{' '}
              {cargosPendientes.length === 1 ? 'cargo pendiente' : 'cargos pendientes'}
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bolsa de recuperaciones
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-400">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {cargandoBolsa ? (
            <div className="mt-3 h-7 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p
              className={cn(
                'mt-3 font-display text-2xl font-bold tabular-nums',
                recuperacionesPendientes > 0
                  ? 'text-green-800 dark:text-green-400'
                  : 'text-slate-900 dark:text-slate-50'
              )}
            >
              {recuperacionesPendientes}{' '}
              {recuperacionesPendientes === 1 ? 'pendiente' : 'pendientes'}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Derechos disponibles por falta
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Grupos fijos
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-400">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {cargandoGrupos ? (
            <div className="mt-3 h-7 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="mt-3 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {gruposDelAlumno.length} {gruposDelAlumno.length === 1 ? 'clase/sem' : 'clases/sem'}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Plazas fijas en agenda semanal
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bonos activos
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <Ticket className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {cargandoSuscripciones ? (
            <div className="mt-3 h-7 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="mt-3 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {resumenBonosActivos
                ? `${resumenBonosActivos.restantes}/${resumenBonosActivos.totales} clases`
                : 'Sin bono'}
            </p>
          )}
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {resumenBonosActivos
              ? resumenBonosActivos.libresReales < resumenBonosActivos.restantes
                ? `${resumenBonosActivos.etiqueta} · ${resumenBonosActivos.libresReales} libres reales`
                : resumenBonosActivos.etiqueta
              : 'Sin bonos prepago activos'}
          </p>
        </Card>
      </div>

      {/* Contenido de Pestañas */}
      {activeTab === 'resumen' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Información del alumno</CardTitle>
              <CardDescription>Datos de contacto, perfil deportivo y trazabilidad</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Phone className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Teléfono
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {alumno.telefono || 'No registrado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Mail className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Correo electrónico
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumno.email || 'No registrado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <IdCard className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  DNI / NIE
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {alumno.dni || 'No registrado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Trophy className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Nivel de juego
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumno.nivelJuego ? `Nivel ${alumno.nivelJuego}` : 'Sin asignar'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Fecha de alta
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatearFechaAlta(alumno.createdAt)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <CreditCard className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Modalidad de pago
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {alumno.modalidadPagoDefecto
                    ? ETIQUETA_MODALIDAD[alumno.modalidadPagoDefecto]
                    : 'Sin especificar'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Facturación familiar</CardTitle>
              <CardDescription>Quién abona las clases y familiares a cargo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {alumno.responsablePagoId !== null ? (
                <div className="space-y-3 rounded-xl border border-amber-200/70 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
                  <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
                    Las clases de este alumno las abona habitualmente:
                  </p>
                  <div className="flex items-center gap-3">
                    {responsablePago && (
                      <Avatar
                        nombre={responsablePago.nombre}
                        apellidos={responsablePago.apellidos}
                        identificador={responsablePago.uuid}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                        {responsablePago
                          ? `${responsablePago.nombre} ${responsablePago.apellidos}`
                          : alumno.pagadorHabitualNombre || 'Titular asignado'}
                      </p>
                      {responsablePago?.telefono && (
                        <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {responsablePago.telefono}
                        </p>
                      )}
                    </div>
                  </div>
                  {responsablePago && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => navigate(`/alumnos/${responsablePago.uuid}`)}
                    >
                      <span>Abrir ficha del pagador</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              ) : alumnosDependientes.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/60">
                    <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                      <Users className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                      Saldo consolidado familiar
                    </span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        saldoFamiliar < 0
                          ? 'text-amber-600 dark:text-amber-500'
                          : 'text-slate-900 dark:text-slate-100'
                      )}
                    >
                      {formateadorEuro.format(saldoFamiliar)}
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                    {alumnosDependientes.map((dependiente) => (
                      <li
                        key={dependiente.uuid}
                        onClick={() => navigate(`/alumnos/${dependiente.uuid}`)}
                        className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar
                            nombre={dependiente.nombre}
                            apellidos={dependiente.apellidos}
                            identificador={dependiente.uuid}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                              {dependiente.nombre} {dependiente.apellidos}
                            </p>
                            <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                              Saldo: {formateadorEuro.format(Number(dependiente.saldoActual ?? 0))}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400">
                  Paga sus propias clases de forma independiente y no tiene familiares a su cargo.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'agenda' && <AlumnoAgendaTab alumnoId={alumno.id} />}
      {activeTab === 'finanzas' && (
        <AlumnoFinanzasTab
          alumno={alumno}
          responsablePago={responsablePago}
          onAbrirAsignarBono={() => setIsAsignarBonoOpen(true)}
          onAbrirCobrarTitular={(titularId) => setCobrarTitularId(titularId)}
        />
      )}

      <AlumnoFormSheet
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        alumno={alumno}
      />

      <AsignarSuscripcionSheet
        isOpen={isAsignarBonoOpen}
        onClose={() => setIsAsignarBonoOpen(false)}
        alumno={alumno}
        responsablePagoNombre={
          responsablePago
            ? `${responsablePago.nombre} ${responsablePago.apellidos}`
            : alumno.pagadorHabitualNombre
        }
      />

      <NuevoCargoSheet
        isOpen={isNuevoCargoOpen}
        onClose={() => setIsNuevoCargoOpen(false)}
      />

      <CobrarAlumnoSheet
        isOpen={cobrarTitularId !== null}
        onClose={() => setCobrarTitularId(null)}
        alumnoInicialId={cobrarTitularId}
      />
    </div>
  );
}

export default AlumnoDetailPage;
