import { CalendarClock, Layers, Loader2, Plus, Tags } from 'lucide-react';
import {
  useCrearServicio,
  useServicios,
  type TipoFacturacion,
} from '@/features/servicios/hooks/useServicios';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const formateadorEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

const ETIQUETA_FACTURACION: Record<TipoFacturacion, string> = {
  CLASE_SUELTA: 'Clase Suelta',
  CUOTA_MENSUAL: 'Cuota Mensual',
  BONO_CLASES: 'Bono Clases',
  PRECIO_PISTA: 'Precio Pista',
};

const VARIANTE_BADGE: Record<TipoFacturacion, BadgeVariant> = {
  BONO_CLASES: 'default',
  CUOTA_MENSUAL: 'default',
  CLASE_SUELTA: 'secondary',
  PRECIO_PISTA: 'outline',
};

const SUFIJO_PRECIO: Record<TipoFacturacion, string> = {
  CLASE_SUELTA: '/ sesión',
  CUOTA_MENSUAL: '/ mes',
  BONO_CLASES: '/ bono',
  PRECIO_PISTA: '/ pista',
};

export function ServiciosPage() {
  const { data: servicios = [], isLoading, isError } = useServicios();
  const crearServicio = useCrearServicio();

  const handleCrearServicioPrueba = () => {
    crearServicio.mutate({
      nombre: 'Clase de Prueba',
      descripcion: 'Cuota mensual de prueba para entrenamientos semanales',
      tipoFacturacion: 'CUOTA_MENSUAL',
      precio: 45,
    });
  };

  return (
    <div className="w-full max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Servicios y Tarifas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Catálogo de cuotas mensuales, bonos de clases y tarifas por sesión
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleCrearServicioPrueba}
          isLoading={crearServicio.isPending}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo Servicio
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Cargando servicios...</span>
        </div>
      ) : isError ? (
        <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
          Error al cargar el catálogo de servicios. Inténtalo de nuevo más tarde.
        </Card>
      ) : servicios.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <Tags className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p>No hay servicios configurados todavía. Pulsa «Nuevo Servicio» para crear el primero.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {servicios.map((servicio) => {
            const precio = Number(servicio.precio ?? 0);

            return (
              <Card key={servicio.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="text-lg leading-snug">{servicio.nombre}</CardTitle>
                      <Badge
                        variant={VARIANTE_BADGE[servicio.tipoFacturacion]}
                        className="shrink-0"
                      >
                        {ETIQUETA_FACTURACION[servicio.tipoFacturacion]}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                        {formateadorEuro.format(precio)}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {SUFIJO_PRECIO[servicio.tipoFacturacion]}
                      </span>
                    </div>

                    {(servicio.numeroClasesIncluidas !== null ||
                      servicio.diasCaducidad !== null) && (
                      <div className="space-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                        {servicio.numeroClasesIncluidas !== null && (
                          <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                            <Layers
                              className="h-3.5 w-3.5 shrink-0 text-green-800 dark:text-green-400"
                              aria-hidden="true"
                            />
                            <span>
                              Incluye {servicio.numeroClasesIncluidas}{' '}
                              {servicio.numeroClasesIncluidas === 1 ? 'clase' : 'clases'}
                            </span>
                          </div>
                        )}
                        {servicio.diasCaducidad !== null && (
                          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                            <CalendarClock
                              className="h-3.5 w-3.5 shrink-0 text-amber-600"
                              aria-hidden="true"
                            />
                            <span>Caducidad: {servicio.diasCaducidad} días</span>
                          </div>
                        )}
                      </div>
                    )}

                    {servicio.descripcion && (
                      <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                        {servicio.descripcion}
                      </p>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        servicio.activo ? 'bg-green-700' : 'bg-slate-300 dark:bg-slate-600'
                      )}
                      aria-hidden="true"
                    />
                    <span>{servicio.activo ? 'Servicio activo' : 'Servicio inactivo'}</span>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ServiciosPage;
