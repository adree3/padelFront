import { type HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'success'
  | 'warning'
  | 'destructive';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const baseClasses =
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors';

const variantClasses: Record<BadgeVariant, string> = {
  default:
    'border-transparent bg-green-800 text-white dark:bg-green-700 dark:text-white',
  secondary:
    'border-transparent bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  outline:
    'border-slate-300 bg-transparent text-slate-700 dark:border-slate-700 dark:text-slate-200',
  success:
    'border-green-200 bg-green-50 text-green-800 dark:border-green-900/60 dark:bg-green-950/60 dark:text-green-400',
  warning:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-400',
  destructive:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span className={cn(baseClasses, variantClasses[variant], className)} {...props} />
  );
}

export default Badge;
