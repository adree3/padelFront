import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Settings, X } from 'lucide-react';
import { RUTAS_NAVEGACION, Sidebar } from '@/components/ui/Sidebar';
import { AjustesEntrenadorSheet } from '@/features/ajustes/components/AjustesEntrenadorSheet';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/useAuthStore';
import { cn } from '@/utils/cn';

function MarcaPadelSoft({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-800 text-sm font-bold tracking-wider text-white shadow-sm">
          PS
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
            PadelSoft
          </span>
          <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-widest text-amber-600">
            Gestión Club
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-800 text-lg font-extrabold tracking-wider text-white shadow-sm">
        PS
      </div>
      <div className="flex flex-col leading-tight">
        <span className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          PadelSoft
        </span>
        <span className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">
          Gestión Club
        </span>
      </div>
    </div>
  );
}

function obtenerIniciales(email?: string): string {
  if (!email) return 'PS';
  const parteLocal = email.split('@')[0] ?? '';
  const segmentos = parteLocal.split(/[._-]/).filter(Boolean);
  if (segmentos.length >= 2) {
    return `${segmentos[0][0]}${segmentos[1][0]}`.toUpperCase();
  }
  return parteLocal.slice(0, 2).toUpperCase() || 'PS';
}

export function MainLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAjustesOpen, setIsAjustesOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const rutaActual =
    RUTAS_NAVEGACION.find((item) =>
      item.exacta ? location.pathname === item.ruta : location.pathname.startsWith(item.ruta)
    )?.etiqueta ?? 'Panel';

  useEffect(() => {
    if (!isMobileMenuOpen && !isUserMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsUserMenuOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        isUserMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen, isUserMenuOpen]);

  const iniciales = obtenerIniciales(user?.email);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar persistente en escritorio */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-24 items-center px-6">
          <MarcaPadelSoft />
        </div>
        <Sidebar
          className="flex-1 overflow-hidden"
          onOpenAjustes={() => setIsAjustesOpen(true)}
        />
      </aside>

      {/* Backdrop del Drawer móvil */}
      <div
        aria-hidden="true"
        onClick={() => setIsMobileMenuOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] transition-opacity duration-200 lg:hidden',
          isMobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      {/* Drawer lateral móvil */}
      <aside
        aria-label="Menú móvil"
        aria-hidden={!isMobileMenuOpen}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200/80 bg-white shadow-xl transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-slate-900 lg:hidden',
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-24 items-center justify-between px-6">
          <MarcaPadelSoft />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Cerrar menú"
            className="h-10 w-10 p-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
        <Sidebar
          className="flex-1 overflow-hidden"
          onNavigate={() => setIsMobileMenuOpen(false)}
          onOpenAjustes={() => setIsAjustesOpen(true)}
        />
      </aside>

      {/* Columna principal: Topbar persistente + contenido */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-5 lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={isMobileMenuOpen}
              className="h-10 w-10 p-0 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>

            <div className="lg:hidden">
              <MarcaPadelSoft compact />
            </div>

            <div className="hidden items-center gap-2.5 lg:flex">
              <span className="h-2.5 w-2.5 rounded-full bg-green-800" aria-hidden="true" />
              <span className="font-display text-base font-semibold tracking-tight text-slate-800 dark:text-slate-100">
                {rutaActual}
              </span>
            </div>
          </div>

          {/* Avatar y menú de usuario arriba a la derecha */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isUserMenuOpen}
              className="flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-3 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 dark:hover:bg-slate-800"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green-800 text-sm font-semibold tracking-wide text-white shadow-sm ring-2 ring-green-800/15">
                {iniciales}
              </span>
              {user && (
                <div className="hidden text-left sm:block">
                  <p className="max-w-[200px] truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {user.email}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                    {user.rol}
                  </p>
                </div>
              )}
              <ChevronDown
                className={cn(
                  'hidden h-4 w-4 text-slate-400 transition-transform sm:block',
                  isUserMenuOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>

            {isUserMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 origin-top-right rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                {user && (
                  <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {user.email}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                      {user.rol}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    setIsAjustesOpen(true);
                  }}
                  className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  <span>Ajustes operativos</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                  }}
                  className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-200 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-5 sm:py-6 lg:px-6 lg:py-6">
          <Outlet />
        </main>
      </div>

      <AjustesEntrenadorSheet
        isOpen={isAjustesOpen}
        onClose={() => setIsAjustesOpen(false)}
      />
    </div>
  );
}

export default MainLayout;
