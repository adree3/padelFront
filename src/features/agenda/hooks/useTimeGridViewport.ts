import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  calcularBloquesFueraDeVista,
  calcularScrollInicialPx,
  type BloqueHorarioBase,
  type BloquesFueraDeVista,
} from '@/features/agenda/utils/agendaLayout';

export interface UseTimeGridViewportOptions {
  bloques: BloqueHorarioBase[];
  horaMin: string;
}

const ESTADO_INICIAL: BloquesFueraDeVista = {
  cantidadArriba: 0,
  cantidadAbajo: 0,
  scrollObjetivoArribaPx: null,
  scrollObjetivoAbajoPx: null,
};

/**
 * Gestiona el auto-scroll inicial al montar (sin reiniciar al cambiar de semana/props)
 * y calcula en tiempo real cuántas clases quedan fuera del recorte visible en escritorio.
 */
export function useTimeGridViewport({ bloques, horaMin }: UseTimeGridViewportOptions) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const scrollInicializadoRef = useRef(false);
  const [fueraDeVista, setFueraDeVista] = useState<BloquesFueraDeVista>(ESTADO_INICIAL);

  const recalcularIndicadores = useCallback(() => {
    const contenedor = scrollRef.current;
    if (!contenedor || contenedor.clientHeight === 0) {
      setFueraDeVista(ESTADO_INICIAL);
      return;
    }

    // Si el contenedor no tiene scroll vertical activo (p. ej. vista móvil sin max-h), no mostrar indicadores
    if (contenedor.scrollHeight <= contenedor.clientHeight + 4) {
      setFueraDeVista(ESTADO_INICIAL);
      return;
    }

    const alturaCabecera = headerRef.current?.offsetHeight ?? 0;
    const alturaBodyVisible = Math.max(0, contenedor.clientHeight - alturaCabecera);

    setFueraDeVista(
      calcularBloquesFueraDeVista(bloques, horaMin, contenedor.scrollTop, alturaBodyVisible)
    );
  }, [bloques, horaMin]);

  // Auto-scroll único al montar el componente
  useLayoutEffect(() => {
    const contenedor = scrollRef.current;
    if (!contenedor || scrollInicializadoRef.current) return;

    if (contenedor.scrollHeight > contenedor.clientHeight + 4) {
      contenedor.scrollTop = calcularScrollInicialPx(bloques, horaMin);
      scrollInicializadoRef.current = true;
    }
    recalcularIndicadores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recalcular indicadores cuando cambian los bloques, el scroll o el tamaño del viewport
  useEffect(() => {
    recalcularIndicadores();

    const contenedor = scrollRef.current;
    if (!contenedor) return;

    const handleScroll = () => recalcularIndicadores();
    contenedor.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      contenedor.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [recalcularIndicadores]);

  const scrollHaciaArriba = useCallback(() => {
    const contenedor = scrollRef.current;
    if (!contenedor || fueraDeVista.scrollObjetivoArribaPx === null) return;
    contenedor.scrollTo({
      top: fueraDeVista.scrollObjetivoArribaPx,
      behavior: 'smooth',
    });
  }, [fueraDeVista.scrollObjetivoArribaPx]);

  const scrollHaciaAbajo = useCallback(() => {
    const contenedor = scrollRef.current;
    if (!contenedor || fueraDeVista.scrollObjetivoAbajoPx === null) return;
    contenedor.scrollTo({
      top: fueraDeVista.scrollObjetivoAbajoPx,
      behavior: 'smooth',
    });
  }, [fueraDeVista.scrollObjetivoAbajoPx]);

  return {
    scrollRef,
    headerRef,
    fueraDeVista,
    scrollHaciaArriba,
    scrollHaciaAbajo,
  };
}
