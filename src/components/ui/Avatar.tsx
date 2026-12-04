import { cn } from '@/utils/cn';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  nombre: string;
  apellidos?: string | null;
  identificador?: string | number | null;
  size?: AvatarSize;
  className?: string;
}

const PALETA_AVATAR = [
  'bg-green-100 text-green-900 ring-green-800/15 dark:bg-green-900/50 dark:text-green-200 dark:ring-green-700/40',
  'bg-amber-100 text-amber-900 ring-amber-700/15 dark:bg-amber-900/50 dark:text-amber-200 dark:ring-amber-700/40',
  'bg-sky-100 text-sky-900 ring-sky-700/15 dark:bg-sky-900/50 dark:text-sky-200 dark:ring-sky-700/40',
  'bg-indigo-100 text-indigo-900 ring-indigo-700/15 dark:bg-indigo-900/50 dark:text-indigo-200 dark:ring-indigo-700/40',
  'bg-emerald-100 text-emerald-900 ring-emerald-700/15 dark:bg-emerald-900/50 dark:text-emerald-200 dark:ring-emerald-700/40',
  'bg-teal-100 text-teal-900 ring-teal-700/15 dark:bg-teal-900/50 dark:text-teal-200 dark:ring-teal-700/40',
  'bg-rose-100 text-rose-900 ring-rose-700/15 dark:bg-rose-900/50 dark:text-rose-200 dark:ring-rose-700/40',
  'bg-violet-100 text-violet-900 ring-violet-700/15 dark:bg-violet-900/50 dark:text-violet-200 dark:ring-violet-700/40',
  'bg-orange-100 text-orange-900 ring-orange-700/15 dark:bg-orange-900/50 dark:text-orange-200 dark:ring-orange-700/40',
  'bg-cyan-100 text-cyan-900 ring-cyan-700/15 dark:bg-cyan-900/50 dark:text-cyan-200 dark:ring-cyan-700/40',
  'bg-fuchsia-100 text-fuchsia-900 ring-fuchsia-700/15 dark:bg-fuchsia-900/50 dark:text-fuchsia-200 dark:ring-fuchsia-700/40',
  'bg-lime-100 text-lime-900 ring-lime-700/15 dark:bg-lime-900/50 dark:text-lime-200 dark:ring-lime-700/40',
] as const;

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-base',
};

function calcularHashDeterminista(semilla: string): number {
  let hash = 5381;
  for (let i = 0; i < semilla.length; i += 1) {
    hash = ((hash << 5) + hash + semilla.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function obtenerInicialesUsuario(nombre: string, apellidos?: string | null): string {
  const primeraNombre = nombre.trim().charAt(0);
  const primerApellido = apellidos?.trim().split(/\s+/)[0]?.charAt(0) ?? '';

  if (primeraNombre && primerApellido) {
    return `${primeraNombre}${primerApellido}`.toUpperCase();
  }

  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0].charAt(0)}${palabras[1].charAt(0)}`.toUpperCase();
  }

  return nombre.trim().slice(0, 2).toUpperCase() || 'US';
}

export function Avatar({
  nombre,
  apellidos,
  identificador,
  size = 'md',
  className,
}: AvatarProps) {
  const iniciales = obtenerInicialesUsuario(nombre, apellidos);
  const semilla =
    identificador !== undefined && identificador !== null && String(identificador).trim() !== ''
      ? String(identificador)
      : `${nombre.trim()} ${apellidos?.trim() ?? ''}`.trim();

  const indiceColor = calcularHashDeterminista(semilla) % PALETA_AVATAR.length;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold tracking-wide ring-1',
        SIZE_CLASSES[size],
        PALETA_AVATAR[indiceColor],
        className
      )}
    >
      {iniciales}
    </span>
  );
}

export default Avatar;
