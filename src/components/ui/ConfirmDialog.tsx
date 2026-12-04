import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, Info, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'default';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  preview?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  isLoading?: boolean;
}

const variantConfig: Record<
  ConfirmDialogVariant,
  {
    icon: typeof Trash2;
    iconBoxClass: string;
    confirmButtonClass: string;
  }
> = {
  danger: {
    icon: Trash2,
    iconBoxClass:
      'bg-red-50 text-red-600 ring-8 ring-red-50/60 dark:bg-red-950/60 dark:text-red-400 dark:ring-red-950/30',
    confirmButtonClass:
      'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-600 dark:bg-red-700 dark:hover:bg-red-800',
  },
  warning: {
    icon: AlertTriangle,
    iconBoxClass:
      'bg-amber-50 text-amber-600 ring-8 ring-amber-50/60 dark:bg-amber-950/60 dark:text-amber-400 dark:ring-amber-950/30',
    confirmButtonClass:
      'bg-amber-600 text-white shadow-sm hover:bg-amber-700 active:bg-amber-800 focus-visible:ring-amber-600',
  },
  default: {
    icon: Info,
    iconBoxClass:
      'bg-green-50 text-green-800 ring-8 ring-green-50/60 dark:bg-green-950/60 dark:text-green-400 dark:ring-green-950/30',
    confirmButtonClass:
      'bg-green-800 text-white shadow-sm hover:bg-green-900 active:bg-green-950 focus-visible:ring-green-800 dark:bg-green-700 dark:hover:bg-green-800',
  },
};

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  preview,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  isLoading = false,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const { icon: Icon, iconBoxClass, confirmButtonClass } = variantConfig[variant];

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => !isLoading && onClose()}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
      />

      {/* Panel vertical centrado */}
      <div className="relative z-10 w-full max-w-[400px] rounded-2xl border border-slate-200/80 bg-white px-7 pb-6 pt-8 text-center shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
        <div
          className={cn(
            'mx-auto flex h-12 w-12 items-center justify-center rounded-full',
            iconBoxClass
          )}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </div>

        <h2
          id="confirm-dialog-title"
          className="mt-5 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
        >
          {title}
        </h2>

        <div
          id="confirm-dialog-description"
          className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400"
        >
          {description}
        </div>

        {preview && <div className="mt-5 text-left">{preview}</div>}

        <div className="mt-7 grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isLoading}
            className="w-full"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onConfirm}
            isLoading={isLoading}
            className={cn('w-full', confirmButtonClass)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
