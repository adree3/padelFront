import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: TooltipSide;
  delayMs?: number;
  disabled?: boolean;
  asChild?: boolean;
  className?: string;
  contentClassName?: string;
}

interface PosicionTooltip {
  top: number;
  left: number;
  sideResuelto: TooltipSide;
  arrowLeft: number;
  arrowTop: number;
}

const SEPARACION_PX = 8;
const MARGEN_VIEWPORT_PX = 8;

type TriggerHandlers = {
  onMouseEnter?: (e: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (e: MouseEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
};

export function Tooltip({
  content,
  children,
  side = 'top',
  delayMs = 140,
  disabled = false,
  asChild = false,
  className,
  contentClassName,
}: TooltipProps) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState<PosicionTooltip | null>(null);

  const tooltipId = useId();
  const triggerElRef = useRef<HTMLElement | null>(null);
  const tooltipElRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const limpiarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cerrar = useCallback(() => {
    limpiarTimer();
    setAbierto(false);
    setPosicion(null);
  }, [limpiarTimer]);

  const abrirConRetraso = useCallback(
    (elemento: HTMLElement) => {
      if (disabled || content === null || content === undefined || content === '') return;
      triggerElRef.current = elemento;
      limpiarTimer();
      if (delayMs <= 0) {
        setAbierto(true);
        return;
      }
      timerRef.current = window.setTimeout(() => {
        setAbierto(true);
      }, delayMs);
    },
    [disabled, content, delayMs, limpiarTimer]
  );

  const calcularPosicion = useCallback(() => {
    const triggerEl = triggerElRef.current;
    const tooltipEl = tooltipElRef.current;
    if (!triggerEl || !tooltipEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const tooltipRect = tooltipEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let sideResuelto: TooltipSide = side;
    if (side === 'top' && triggerRect.top < tooltipRect.height + SEPARACION_PX + MARGEN_VIEWPORT_PX) {
      sideResuelto = 'bottom';
    } else if (
      side === 'bottom' &&
      vh - triggerRect.bottom < tooltipRect.height + SEPARACION_PX + MARGEN_VIEWPORT_PX
    ) {
      sideResuelto = 'top';
    } else if (
      side === 'left' &&
      triggerRect.left < tooltipRect.width + SEPARACION_PX + MARGEN_VIEWPORT_PX
    ) {
      sideResuelto = 'right';
    } else if (
      side === 'right' &&
      vw - triggerRect.right < tooltipRect.width + SEPARACION_PX + MARGEN_VIEWPORT_PX
    ) {
      sideResuelto = 'left';
    }

    let top = 0;
    let left = 0;

    if (sideResuelto === 'top' || sideResuelto === 'bottom') {
      top =
        sideResuelto === 'top'
          ? triggerRect.top - tooltipRect.height - SEPARACION_PX
          : triggerRect.bottom + SEPARACION_PX;
      left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
      left = Math.max(MARGEN_VIEWPORT_PX, Math.min(left, vw - tooltipRect.width - MARGEN_VIEWPORT_PX));
    } else {
      left =
        sideResuelto === 'left'
          ? triggerRect.left - tooltipRect.width - SEPARACION_PX
          : triggerRect.right + SEPARACION_PX;
      top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
      top = Math.max(MARGEN_VIEWPORT_PX, Math.min(top, vh - tooltipRect.height - MARGEN_VIEWPORT_PX));
    }

    const triggerCenterX = triggerRect.left + triggerRect.width / 2;
    const triggerCenterY = triggerRect.top + triggerRect.height / 2;
    const arrowLeft = Math.max(10, Math.min(triggerCenterX - left, tooltipRect.width - 10));
    const arrowTop = Math.max(10, Math.min(triggerCenterY - top, tooltipRect.height - 10));

    setPosicion({ top, left, sideResuelto, arrowLeft, arrowTop });
  }, [side]);

  useLayoutEffect(() => {
    if (!abierto) return;
    calcularPosicion();
  }, [abierto, content, calcularPosicion]);

  useEffect(() => {
    if (!abierto) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cerrar();
    };
    const handleScrollOrResize = () => cerrar();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [abierto, cerrar]);

  useEffect(() => limpiarTimer, [limpiarTimer]);

  if (disabled || content === null || content === undefined || content === '') {
    return <>{children}</>;
  }

  const handleMouseEnter = (e: MouseEvent<HTMLElement>) => abrirConRetraso(e.currentTarget);
  const handleMouseLeave = () => cerrar();
  const handleFocus = (e: FocusEvent<HTMLElement>) => abrirConRetraso(e.currentTarget);
  const handleBlur = () => cerrar();
  const handlePointerDown = () => cerrar();

  let triggerNode: ReactNode;

  if (asChild && isValidElement<TriggerHandlers>(children)) {
    const child = children as ReactElement<TriggerHandlers>;
    triggerNode = cloneElement(child, {
      onMouseEnter: (e: MouseEvent<HTMLElement>) => {
        child.props.onMouseEnter?.(e);
        handleMouseEnter(e);
      },
      onMouseLeave: (e: MouseEvent<HTMLElement>) => {
        child.props.onMouseLeave?.(e);
        handleMouseLeave();
      },
      onFocus: (e: FocusEvent<HTMLElement>) => {
        child.props.onFocus?.(e);
        handleFocus(e);
      },
      onBlur: (e: FocusEvent<HTMLElement>) => {
        child.props.onBlur?.(e);
        handleBlur();
      },
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        child.props.onPointerDown?.(e);
        handlePointerDown();
      },
      'aria-describedby': abierto ? tooltipId : child.props['aria-describedby'],
    });
  } else {
    triggerNode = (
      <span
        className={cn('inline-flex', className)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onPointerDown={handlePointerDown}
        aria-describedby={abierto ? tooltipId : undefined}
      >
        {children}
      </span>
    );
  }

  return (
    <>
      {triggerNode}
      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipElRef}
            id={tooltipId}
            role="tooltip"
            style={{
              top: posicion ? `${posicion.top}px` : '-9999px',
              left: posicion ? `${posicion.left}px` : '-9999px',
            }}
            className={cn(
              'pointer-events-none fixed z-[100] max-w-xs rounded-lg bg-slate-900/95 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-slate-50 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700',
              posicion ? 'opacity-100' : 'opacity-0',
              contentClassName
            )}
          >
            {content}
            {posicion && (
              <span
                aria-hidden="true"
                style={
                  posicion.sideResuelto === 'top' || posicion.sideResuelto === 'bottom'
                    ? { left: `${posicion.arrowLeft - 4}px` }
                    : { top: `${posicion.arrowTop - 4}px` }
                }
                className={cn(
                  'absolute h-2 w-2 rotate-45 bg-slate-900/95 dark:bg-slate-800',
                  posicion.sideResuelto === 'top' && '-bottom-1',
                  posicion.sideResuelto === 'bottom' && '-top-1',
                  posicion.sideResuelto === 'left' && '-right-1',
                  posicion.sideResuelto === 'right' && '-left-1'
                )}
              />
            )}
          </div>,
          document.body
        )}
    </>
  );
}

export default Tooltip;
