import { useMemo, useState } from 'react';
import { CalendarDays, CalendarPlus, Loader2, Plus } from 'lucide-react';
import { useSesiones, type SesionClaseDto } from '@/features/calendario/hooks/useSesiones';
import {
  agruparSesionesPorFecha,
  calcularKpisDiarios,
  calcularMapaKpisPorFecha,
  obtenerTituloSesion,
} from '@/features/calendario/utils/calendarioMetrics';
import {
  CalendarioToolbar,
  type VistaCalendario,
} from '@/features/calendario/components/CalendarioToolbar';
import { CalendarioWeeklyGrid } from '@/features/calendario/components/CalendarioWeeklyGrid';
import { DateStrip } from '@/features/calendario/components/DateStrip';
import { SesionCard } from '@/features/calendario/components/SesionCard';
import { CubrirPlazaSheet } from '@/features/calendario/components/CubrirPlazaSheet';
import { GenerarSesionesSheet } from '@/features/calendario/components/GenerarSesionesSheet';
import { NuevaClaseSueltaSheet } from '@/features/calendario/components/NuevaClaseSueltaSheet';
import { useClubes, usePistas } from '@/features/instalaciones/hooks/useInstalaciones';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';

function formatearFechaIsoLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function parsearFechaIsoLocal(fechaIso: string): Date {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  return new Date(anio, (mes || 1) - 1, dia || 1);
}

function desplazarFechaIso(fechaIso: string, deltaDias: number): string {
  const fecha = parsearFechaIsoLocal(fechaIso);
  fecha.setDate(fecha.getDate() + deltaDias);
  return formatearFechaIsoLocal(fecha);
}

function obtenerDiasSemanaIso(fechaIso: string): string[] {
  const fecha = parsearFechaIsoLocal(fechaIso);
  const diaSemanaJs = fecha.getDay();
  const offsetLunes = diaSemanaJs === 0 ? -6 : 1 - diaSemanaJs;
  const lunes = new Date(fecha);
  lunes.setDate(fecha.getDate() + offsetLunes);

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + idx);
    return formatearFechaIsoLocal(d);
  });
}

function obtenerVistaInicial(): VistaCalendario {
  if (typeof window !== 'undefined' && window.innerWidth >= 768) {
    return 'semana';
  }
  return 'dia';
}

interface PlazaACubrirState {
  sesionId: number;
  posicion: number;
}

export function CalendarioPage() {
  const hoyIso = useMemo(() => formatearFechaIsoLocal(new Date()), []);
  const [vistaActiva, setVistaActiva] = useState<VistaCalendario>(obtenerVistaInicial);
  const [fechaActiva, setFechaActiva] = useState<string>(hoyIso);
  const [filtroPistaId, setFiltroPistaId] = useState<number | 'TODAS'>('TODAS');

  const [isGenerarOpen, setIsGenerarOpen] = useState(false);
  const [isNuevaSueltaOpen, setIsNuevaSueltaOpen] = useState(false);
  const [sesionDetalleId, setSesionDetalleId] = useState<number | null>(null);
  const [plazaACubrir, setPlazaACubrir] = useState<PlazaACubrirState | null>(null);

  const diasSemana = useMemo(() => obtenerDiasSemanaIso(fechaActiva), [fechaActiva]);
  const inicioSemana = diasSemana[0];
  const finSemana = diasSemana[6];

  const { data: sesiones = [], isLoading, isError } = useSesiones(inicioSemana, finSemana);
  const { data: pistas = [] } = usePistas();
  const { data: clubes = [] } = useClubes();

  const coloresPorClub = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const club of clubes) {
      if (club.colorHex) mapa.set(club.id, club.colorHex);
    }
    return mapa;
  }, [clubes]);

  const sesionesFiltradas = useMemo(() => {
    if (filtroPistaId === 'TODAS') return sesiones;
    return sesiones.filter((s) => s.pistaId === filtroPistaId);
  }, [sesiones, filtroPistaId]);

  const sesionesPorFecha = useMemo(
    () => agruparSesionesPorFecha(sesionesFiltradas),
    [sesionesFiltradas]
  );
  const kpisPorFecha = useMemo(
    () => calcularMapaKpisPorFecha(sesionesFiltradas),
    [sesionesFiltradas]
  );

  const sesionesDelDia = useMemo(
    () => sesionesPorFecha.get(fechaActiva) ?? [],
    [sesionesPorFecha, fechaActiva]
  );

  const kpisDiaActivo = useMemo(() => calcularKpisDiarios(sesionesDelDia), [sesionesDelDia]);

  const sesionDetalle = useMemo<SesionClaseDto | null>(() => {
    if (sesionDetalleId === null) return null;
    return sesiones.find((s) => s.id === sesionDetalleId) ?? null;
  }, [sesiones, sesionDetalleId]);

  const sesionParaCubrir = useMemo<SesionClaseDto | null>(() => {
    if (!plazaACubrir) return null;
    return sesiones.find((s) => s.id === plazaACubrir.sesionId) ?? null;
  }, [sesiones, plazaACubrir]);

  const handleCubrirPlaza = (sesion: SesionClaseDto, posicion: number) => {
    setSesionDetalleId(null);
    setPlazaACubrir({ sesionId: sesion.id, posicion });
  };

  const handleSelectDiaDesdeSemana = (fechaIso: string) => {
    setFechaActiva(fechaIso);
    setVistaActiva('dia');
  };

  return (
    <div className="w-full max-w-[1600px] space-y-5">
      {/* Cabecera */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Calendario de Clases
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Operativa diaria a pie de pista, vista semanal y clases sueltas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setIsNuevaSueltaOpen(true)}>
            <Plus className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
            Nueva Clase Suelta
          </Button>
          <Button variant="primary" onClick={() => setIsGenerarOpen(true)}>
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Generar desde Agenda
          </Button>
        </div>
      </div>

      {/* Barra de herramientas: Filtro Pista + Selector Día / Semana / Mes */}
      <CalendarioToolbar
        vistaActiva={vistaActiva}
        onChangeVista={setVistaActiva}
        pistas={pistas}
        filtroPistaId={filtroPistaId}
        onChangeFiltroPista={setFiltroPistaId}
        totalSesiones={sesionesFiltradas.length}
      />

      {/* Contenido según vista activa */}
      {vistaActiva === 'mes' ? (
        <Card className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <div>En construcción</div>
        </Card>
      ) : vistaActiva === 'semana' ? (
        isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
            <span>Cargando sesiones de la semana...</span>
          </div>
        ) : isError ? (
          <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
            Error al cargar el calendario de clases. Inténtalo de nuevo más tarde.
          </Card>
        ) : (
          <CalendarioWeeklyGrid
            sesiones={sesionesFiltradas}
            diasSemana={diasSemana}
            hoyIso={hoyIso}
            fechaActiva={fechaActiva}
            coloresPorClub={coloresPorClub}
            onSelectSesion={(sesion) => setSesionDetalleId(sesion.id)}
            onSelectDia={handleSelectDiaDesdeSemana}
            onCambiarSemana={(delta) => setFechaActiva((prev) => desplazarFechaIso(prev, delta))}
            onIrAHoy={() => setFechaActiva(hoyIso)}
          />
        )
      ) : (
        <div className="space-y-5">
          <DateStrip
            fechaActiva={fechaActiva}
            hoyIso={hoyIso}
            diasSemana={diasSemana}
            kpisPorFecha={kpisPorFecha}
            kpisDiaActivo={kpisDiaActivo}
            onSelectFecha={setFechaActiva}
            onCambiarSemana={(delta) => setFechaActiva((prev) => desplazarFechaIso(prev, delta))}
            onIrAHoy={() => setFechaActiva(hoyIso)}
          />

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando sesiones de la semana...</span>
            </div>
          ) : isError ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al cargar el calendario de clases. Inténtalo de nuevo más tarde.
            </Card>
          ) : sesionesDelDia.length === 0 ? (
            <Card className="flex flex-col items-center justify-center gap-3 p-10 text-center">
              <CalendarDays
                className="h-9 w-9 text-slate-300 dark:text-slate-600"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No hay clases programadas para este día
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Crea una clase suelta o genera las sesiones desde tu Agenda Fija.
                </p>
              </div>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsNuevaSueltaOpen(true)}
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4 text-green-800 dark:text-green-400" aria-hidden="true" />
                  Nueva Clase Suelta
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsGenerarOpen(true)}
                  className="gap-1.5"
                >
                  <CalendarPlus
                    className="h-4 w-4 text-green-800 dark:text-green-400"
                    aria-hidden="true"
                  />
                  Generar desde Agenda
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {sesionesDelDia.map((sesion) => (
                <SesionCard
                  key={sesion.id}
                  sesion={sesion}
                  colorClubHex={coloresPorClub.get(sesion.clubId)}
                  onCubrirPlaza={handleCubrirPlaza}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Panel rápido de sesión al pulsar un bloque en Vista Semanal */}
      <Sheet
        isOpen={Boolean(sesionDetalle)}
        onClose={() => setSesionDetalleId(null)}
        title={sesionDetalle ? obtenerTituloSesion(sesionDetalle) : 'Detalle de sesión'}
        description={
          sesionDetalle
            ? `${sesionDetalle.fecha} · ${sesionDetalle.horaInicio.slice(0, 5)} - ${sesionDetalle.horaFin.slice(0, 5)}`
            : undefined
        }
        className="sm:max-w-lg"
      >
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {sesionDetalle && (
            <SesionCard
              sesion={sesionDetalle}
              colorClubHex={coloresPorClub.get(sesionDetalle.clubId)}
              onCubrirPlaza={handleCubrirPlaza}
            />
          )}
        </div>
      </Sheet>

      <NuevaClaseSueltaSheet
        isOpen={isNuevaSueltaOpen}
        onClose={() => setIsNuevaSueltaOpen(false)}
        fechaDefecto={fechaActiva}
      />

      <GenerarSesionesSheet
        isOpen={isGenerarOpen}
        onClose={() => setIsGenerarOpen(false)}
        fechaInicioDefecto={inicioSemana}
        fechaFinDefecto={finSemana}
      />

      <CubrirPlazaSheet
        isOpen={Boolean(plazaACubrir && sesionParaCubrir)}
        onClose={() => setPlazaACubrir(null)}
        sesion={sesionParaCubrir}
        posicionPista={plazaACubrir?.posicion ?? null}
      />
    </div>
  );
}

export default CalendarioPage;
