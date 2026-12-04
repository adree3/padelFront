import { useMemo, useState } from 'react';
import { CalendarClock, Loader2, Plus } from 'lucide-react';
import {
  useGrupos,
  type GrupoAlumnoFijoDto,
  type GrupoHorarioDto,
} from '@/features/agenda/hooks/useGrupos';
import { useClubes, usePistas } from '@/features/instalaciones/hooks/useInstalaciones';
import {
  calcularMetricasGlobales,
  filtrarGruposVigentes,
} from '@/features/agenda/utils/agendaMetrics';
import { AgendaKpiBar } from '@/features/agenda/components/AgendaKpiBar';
import { AgendaToolbar, type VistaAgenda } from '@/features/agenda/components/AgendaToolbar';
import { AgendaCardsView } from '@/features/agenda/components/AgendaCardsView';
import { AgendaWeeklyGrid } from '@/features/agenda/components/AgendaWeeklyGrid';
import { AgendaCourtMatrix } from '@/features/agenda/components/AgendaCourtMatrix';
import { GrupoDetailSheet } from '@/features/agenda/components/GrupoDetailSheet';
import { GrupoFormSheet } from '@/features/agenda/components/GrupoFormSheet';
import { AsignarAlumnoSheet } from '@/features/agenda/components/AsignarAlumnoSheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function AgendaPage() {
  const [vistaActiva, setVistaActiva] = useState<VistaAgenda>('horario');
  const [filtroPistaId, setFiltroPistaId] = useState<number | 'TODAS'>('TODAS');
  const [soloVigentes, setSoloVigentes] = useState(true);
  const [isGrupoFormOpen, setIsGrupoFormOpen] = useState(false);
  const [grupoEditando, setGrupoEditando] = useState<GrupoHorarioDto | null>(null);
  const [grupoDetalleId, setGrupoDetalleId] = useState<number | null>(null);
  const [grupoParaAsignar, setGrupoParaAsignar] = useState<GrupoHorarioDto | null>(null);
  const [posicionInicialAsignar, setPosicionInicialAsignar] = useState<number | null>(null);
  const [asignacionEditando, setAsignacionEditando] = useState<GrupoAlumnoFijoDto | null>(null);

  const { data: grupos = [], isLoading, isError } = useGrupos();
  const { data: pistas = [] } = usePistas();
  const { data: clubes = [] } = useClubes();

  const coloresPorClub = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const club of clubes) {
      if (club.colorHex) {
        mapa.set(club.id, club.colorHex);
      }
    }
    return mapa;
  }, [clubes]);

  const pistasVisibles = useMemo(
    () =>
      filtroPistaId === 'TODAS' ? pistas : pistas.filter((pista) => pista.id === filtroPistaId),
    [pistas, filtroPistaId]
  );

  const gruposFiltrados = useMemo(() => {
    const base = soloVigentes ? filtrarGruposVigentes(grupos) : grupos;
    if (filtroPistaId === 'TODAS') {
      return base;
    }
    return base.filter((grupo) => grupo.pistaId === filtroPistaId);
  }, [grupos, soloVigentes, filtroPistaId]);

  const metricasGlobales = useMemo(
    () => calcularMetricasGlobales(gruposFiltrados),
    [gruposFiltrados]
  );

  const grupoDetalle = useMemo(
    () => (grupoDetalleId !== null ? grupos.find((g) => g.id === grupoDetalleId) ?? null : null),
    [grupos, grupoDetalleId]
  );

  const handleAbrirNuevoGrupo = () => {
    setGrupoEditando(null);
    setIsGrupoFormOpen(true);
  };

  const handleAbrirEditarGrupo = (grupo: GrupoHorarioDto) => {
    setGrupoDetalleId(null);
    setGrupoEditando(grupo);
    setIsGrupoFormOpen(true);
  };

  const handleCerrarGrupoForm = () => {
    setIsGrupoFormOpen(false);
    setGrupoEditando(null);
  };

  const handleAbrirAsignar = (grupo: GrupoHorarioDto, posicion: number | null = null) => {
    setGrupoDetalleId(null);
    setAsignacionEditando(null);
    setPosicionInicialAsignar(posicion);
    setGrupoParaAsignar(grupo);
  };

  const handleAbrirEditarAlumno = (grupo: GrupoHorarioDto, asignacion: GrupoAlumnoFijoDto) => {
    setGrupoDetalleId(null);
    setPosicionInicialAsignar(null);
    setAsignacionEditando(asignacion);
    setGrupoParaAsignar(grupo);
  };

  const handleCerrarAsignar = () => {
    setGrupoParaAsignar(null);
    setPosicionInicialAsignar(null);
    setAsignacionEditando(null);
  };

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Agenda Fija
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Plantilla semanal de grupos horarios, métricas de ocupación y plazas asignadas por pista
          </p>
        </div>

        <Button variant="primary" onClick={handleAbrirNuevoGrupo}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo Grupo
        </Button>
      </div>

      <AgendaKpiBar metricas={metricasGlobales} isLoading={isLoading} />

      <AgendaToolbar
        vistaActiva={vistaActiva}
        onChangeVista={setVistaActiva}
        pistas={pistas}
        filtroPistaId={filtroPistaId}
        onChangeFiltroPista={setFiltroPistaId}
        soloVigentes={soloVigentes}
        onChangeSoloVigentes={setSoloVigentes}
        totalGrupos={gruposFiltrados.length}
      />

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando grupos horarios...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar la agenda fija. Inténtalo de nuevo más tarde.
        </Card>
      ) : vistaActiva === 'pistas' ? (
        <AgendaCourtMatrix
          grupos={gruposFiltrados}
          pistas={pistasVisibles}
          coloresPorClub={coloresPorClub}
          onSelectGrupo={(grupo) => setGrupoDetalleId(grupo.id)}
        />
      ) : gruposFiltrados.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <CalendarClock className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p>
            {grupos.length === 0
              ? 'No hay grupos horarios configurados todavía. Pulsa «Nuevo Grupo» para crear el primero.'
              : 'Ningún grupo horario coincide con los filtros actuales.'}
          </p>
        </Card>
      ) : vistaActiva === 'horario' ? (
        <AgendaWeeklyGrid
          grupos={gruposFiltrados}
          onSelectGrupo={(grupo) => setGrupoDetalleId(grupo.id)}
          coloresPorClub={coloresPorClub}
        />
      ) : (
        <AgendaCardsView
          grupos={gruposFiltrados}
          onSelectGrupo={(grupo) => setGrupoDetalleId(grupo.id)}
          onAsignarAlumno={(grupo, posicion) => handleAbrirAsignar(grupo, posicion)}
          onEditarAlumno={handleAbrirEditarAlumno}
        />
      )}

      <GrupoDetailSheet
        grupo={grupoDetalle}
        colorClubHex={grupoDetalle ? coloresPorClub.get(grupoDetalle.clubId) : undefined}
        onClose={() => setGrupoDetalleId(null)}
        onAsignarEnPosicion={(grupo, posicion) => handleAbrirAsignar(grupo, posicion)}
        onEditarGrupo={handleAbrirEditarGrupo}
        onEditarAlumno={handleAbrirEditarAlumno}
      />

      <GrupoFormSheet
        isOpen={isGrupoFormOpen}
        onClose={handleCerrarGrupoForm}
        grupo={grupoEditando}
      />

      <AsignarAlumnoSheet
        isOpen={Boolean(grupoParaAsignar)}
        onClose={handleCerrarAsignar}
        grupo={grupoParaAsignar}
        posicionInicial={posicionInicialAsignar}
        asignacionEditando={asignacionEditando}
        colorClubHex={grupoParaAsignar ? coloresPorClub.get(grupoParaAsignar.clubId) : undefined}
      />
    </div>
  );
}

export default AgendaPage;
