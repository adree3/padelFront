import { useState } from 'react';
import { Building2, Loader2, MapPin, Plus, Shield, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  useClubes,
  useCrearClub,
  useCrearPista,
  usePistas,
  type SuperficiePista,
  type TipoPared,
} from '@/features/instalaciones/hooks/useInstalaciones';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { cn } from '@/utils/cn';

type TabInstalaciones = 'clubes' | 'pistas';

const ETIQUETA_SUPERFICIE: Record<SuperficiePista, string> = {
  MOQUETA_AZUL: 'Moqueta azul',
  MOQUETA_VERDE: 'Moqueta verde',
  HORMIGON: 'Hormigón',
};

const ETIQUETA_PARED: Record<TipoPared, string> = {
  CRISTAL: 'Cristal',
  MURO: 'Muro',
};

export function InstalacionesPage() {
  const [tabActiva, setTabActiva] = useState<TabInstalaciones>('clubes');

  const {
    data: clubes = [],
    isLoading: cargandoClubes,
    isError: errorClubes,
  } = useClubes();
  const {
    data: pistas = [],
    isLoading: cargandoPistas,
    isError: errorPistas,
  } = usePistas();

  const crearClub = useCrearClub();
  const crearPista = useCrearPista();

  const handleAnadirClubPrueba = () => {
    const numero = clubes.length + 1;
    crearClub.mutate({
      nombre: `Club de Prueba ${numero}`,
      direccion: 'Madrid',
      notas: 'Club de prueba creado desde la interfaz',
      colorHex: '#FF0000',
    });
  };

  const handleAnadirPistaPrueba = () => {
    const primerClub = clubes[0];
    if (!primerClub) {
      toast.error('Debes tener al menos un club para añadir una pista');
      return;
    }

    const numero = pistas.length + 1;
    crearPista.mutate({
      clubId: primerClub.id,
      nombre: `Pista de Prueba ${numero}`,
      esCubierta: true,
      superficie: 'MOQUETA_AZUL',
      tipoPared: 'CRISTAL',
      capacidadMaxima: 4,
    });
  };

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Instalaciones
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gestiona los clubes y pistas disponibles para tus clases
          </p>
        </div>

        {tabActiva === 'clubes' ? (
          <Button
            variant="primary"
            onClick={handleAnadirClubPrueba}
            isLoading={crearClub.isPending}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Añadir Club
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={handleAnadirPistaPrueba}
            isLoading={crearPista.isPending}
            disabled={cargandoClubes}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Añadir Pista
          </Button>
        )}
      </div>

      {/* Pestañas Clubes / Pistas */}
      <div
        role="tablist"
        aria-label="Secciones de instalaciones"
        className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tabActiva === 'clubes'}
          onClick={() => setTabActiva('clubes')}
          className={cn(
            'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
            tabActiva === 'clubes'
              ? 'bg-green-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          )}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          Clubes
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-semibold',
              tabActiva === 'clubes'
                ? 'bg-green-700 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            )}
          >
            {clubes.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tabActiva === 'pistas'}
          onClick={() => setTabActiva('pistas')}
          className={cn(
            'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
            tabActiva === 'pistas'
              ? 'bg-green-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          )}
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          Pistas
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-semibold',
              tabActiva === 'pistas'
                ? 'bg-green-700 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            )}
          >
            {pistas.length}
          </span>
        </button>
      </div>

      {/* Sección Clubes */}
      {tabActiva === 'clubes' && (
        <section aria-label="Listado de clubes">
          {cargandoClubes ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando clubes...</span>
            </div>
          ) : errorClubes ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al cargar los clubes. Inténtalo de nuevo más tarde.
            </Card>
          ) : clubes.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No hay clubes registrados todavía. Pulsa «Añadir Club» para crear el primero.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {clubes.map((club) => (
                <Card key={club.id} className="overflow-hidden">
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: club.colorHex ?? '#166534' }}
                  />
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg">{club.nombre}</CardTitle>
                      {club.colorHex && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-0.5 text-xs font-mono text-slate-600 dark:border-slate-700 dark:text-slate-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: club.colorHex }}
                          />
                          {club.colorHex}
                        </span>
                      )}
                    </div>
                    <CardDescription className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                      <span>{club.direccion || 'Sin dirección especificada'}</span>
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sección Pistas */}
      {tabActiva === 'pistas' && (
        <section aria-label="Listado de pistas">
          {cargandoPistas ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
              <span>Cargando pistas...</span>
            </div>
          ) : errorPistas ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              Error al cargar las pistas. Inténtalo de nuevo más tarde.
            </Card>
          ) : pistas.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No hay pistas registradas todavía. Pulsa «Añadir Pista» para crear la primera.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pistas.map((pista) => (
                <Card key={pista.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg">{pista.nombre}</CardTitle>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
                          pista.esCubierta
                            ? 'bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                        )}
                      >
                        {pista.esCubierta ? 'Cubierta' : 'Exterior'}
                      </span>
                    </div>
                    <CardDescription className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>{pista.clubNombre}</span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">
                      <Shield className="h-3.5 w-3.5 text-green-800 dark:text-green-400" aria-hidden="true" />
                      {ETIQUETA_SUPERFICIE[pista.superficie]} · {ETIQUETA_PARED[pista.tipoPared]}
                    </span>
                    {pista.capacidadMaxima !== null && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">
                        <Users className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        Máx. {pista.capacidadMaxima} jugadores
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default InstalacionesPage;
