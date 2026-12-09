import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface RutaNavegacion {
  etiqueta: string;
  ruta: string;
  icono: LucideIcon;
  exacta?: boolean;
}

export const RUTAS_NAVEGACION: RutaNavegacion[] = [
  { etiqueta: 'Dashboard', ruta: '/', icono: LayoutDashboard, exacta: true },
  { etiqueta: 'Calendario', ruta: '/calendario', icono: CalendarDays },
  { etiqueta: 'Agenda Fija', ruta: '/agenda', icono: Clock },
  { etiqueta: 'Alumnos', ruta: '/alumnos', icono: Users },
  { etiqueta: 'Finanzas', ruta: '/finanzas', icono: Wallet },
  { etiqueta: 'Servicios', ruta: '/servicios', icono: Tags },
  { etiqueta: 'Instalaciones', ruta: '/instalaciones', icono: MapPin },
];

export interface SidebarProps {
  onNavigate?: () => void;
  onOpenAjustes?: () => void;
  className?: string;
}

const baseLinkClasses =
  'group relative flex items-center gap-4 rounded-xl px-4 py-3.5 text-base font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800';

const activeLinkClasses =
  'bg-green-50/90 text-green-900 font-semibold ring-1 ring-green-800/10 dark:bg-green-950/50 dark:text-green-400 dark:ring-green-800/30';

const inactiveLinkClasses =
  'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-100';

export function Sidebar({ onNavigate, onOpenAjustes, className }: SidebarProps) {
  const logout = useAuthStore((state) => state.logout);

  const handleOpenAjustes = () => {
    onNavigate?.();
    onOpenAjustes?.();
  };

  const handleLogout = () => {
    onNavigate?.();
    logout();
  };

  return (
    <div className={cn('flex h-full flex-col justify-between', className)}>
      <nav
        aria-label="Navegación principal"
        className="flex-1 space-y-2.5 overflow-y-auto px-4 pb-5 pt-2"
      >
        {RUTAS_NAVEGACION.map(({ etiqueta, ruta, icono: Icono, exacta }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end={exacta}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(baseLinkClasses, isActive ? activeLinkClasses : inactiveLinkClasses)
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-7 w-1.5 -translate-y-1/2 rounded-r-full bg-green-800 dark:bg-green-500"
                  />
                )}
                <Icono
                  className={cn(
                    'h-5 w-5 shrink-0 transition-colors',
                    isActive
                      ? 'text-green-800 dark:text-green-400'
                      : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-200'
                  )}
                  aria-hidden="true"
                />
                <span>{etiqueta}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-slate-200/80 p-2.5 dark:border-slate-800">
        {onOpenAjustes && (
          <Button
            variant="ghost"
            onClick={handleOpenAjustes}
            className="h-11 w-full justify-start gap-3.5 px-3.5 text-base text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
          >
            <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Ajustes</span>
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={handleLogout}
          className="h-11 w-full justify-start gap-3.5 px-3.5 text-base text-slate-600 hover:bg-red-50 hover:text-red-700 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
        >
          <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Cerrar sesión</span>
        </Button>
      </div>
    </div>
  );
}

export default Sidebar;
