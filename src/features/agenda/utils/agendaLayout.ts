import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';

export const PIXELES_POR_MINUTO = 1.5;

export interface BloqueHorarioBase {
  id: number;
  horaInicio: string;
  horaFin: string;
}

export interface RangoHorarioGrid {
  horaMin: string;
  horaMax: string;
}

export interface EstiloPosicionY {
  top: string;
  height: string;
}

export interface CarrilSolapamiento {
  col: number;
  totalCols: number;
}

export type TipoConflictoHorario = 'pista' | 'monitor';

const HORA_MIN_ESTABLE = 8;
const HORA_MAX_ESTABLE = 23;
const HORA_MIN_FALLBACK = '08:00';
const HORA_MAX_FALLBACK = '23:00';
const HORA_SCROLL_DEFECTO = '15:30';
const MARGEN_SCROLL_INICIAL_MIN = 30;
const ALTURA_MINIMA_BLOQUE_PX = 54;

/**
 * Devuelve el día de la semana ISO actual (1 = Lunes ... 7 = Domingo).
 */
export function obtenerDiaSemanaActual(fecha: Date = new Date()): number {
  const diaJs = fecha.getDay();
  return diaJs === 0 ? 7 : diaJs;
}

export function convertirHoraAMinutos(hora: string): number {
  const [horasStr = '0', minutosStr = '0'] = hora.split(':');
  const horas = Number(horasStr);
  const minutos = Number(minutosStr);
  if (Number.isNaN(horas) || Number.isNaN(minutos)) {
    return 0;
  }
  return horas * 60 + minutos;
}

function formatearHoraEntera(horaEntera: number): string {
  const acotada = Math.min(24, Math.max(0, horaEntera));
  return `${String(acotada).padStart(2, '0')}:00`;
}

/**
 * Devuelve un eje horario fijo y estable de 08:00 a 23:00 para preservar la memoria
 * espacial al navegar entre semanas o días. Solo se amplía si existe algún bloque
 * fuera de esa franja extrema (antes de las 08:00 o después de las 23:00).
 */
export function calcularRangoHorario(bloques: BloqueHorarioBase[]): RangoHorarioGrid {
  if (bloques.length === 0) {
    return { horaMin: HORA_MIN_FALLBACK, horaMax: HORA_MAX_FALLBACK };
  }

  let horaInicioEntera = HORA_MIN_ESTABLE;
  let horaFinEntera = HORA_MAX_ESTABLE;

  for (const bloque of bloques) {
    const ini = convertirHoraAMinutos(bloque.horaInicio);
    const fin = convertirHoraAMinutos(bloque.horaFin);
    const hIni = Math.max(0, Math.floor(ini / 60));
    const hFin = Math.min(24, Math.ceil(fin / 60));
    if (hIni < horaInicioEntera) horaInicioEntera = hIni;
    if (hFin > horaFinEntera) horaFinEntera = hFin;
  }

  return {
    horaMin: formatearHoraEntera(horaInicioEntera),
    horaMax: formatearHoraEntera(horaFinEntera),
  };
}

/**
 * Calcula la posición inicial de scrollTop en píxeles para el viewport del Time-Grid:
 * - Si hay bloques, 30 minutos antes del inicio de la primera clase del conjunto.
 * - Si no hay bloques, posicionado en las 15:30.
 */
export function calcularScrollInicialPx(
  bloques: BloqueHorarioBase[],
  horaMin: string = HORA_MIN_FALLBACK
): number {
  const minGrid = convertirHoraAMinutos(horaMin);
  let objetivoMin = convertirHoraAMinutos(HORA_SCROLL_DEFECTO);

  if (bloques.length > 0) {
    let minInicio = Number.POSITIVE_INFINITY;
    for (const bloque of bloques) {
      const ini = convertirHoraAMinutos(bloque.horaInicio);
      if (ini < minInicio) minInicio = ini;
    }
    if (Number.isFinite(minInicio)) {
      objetivoMin = minInicio - MARGEN_SCROLL_INICIAL_MIN;
    }
  }

  return Math.max(0, Math.round((objetivoMin - minGrid) * PIXELES_POR_MINUTO));
}

export interface BloquesFueraDeVista {
  cantidadArriba: number;
  cantidadAbajo: number;
  scrollObjetivoArribaPx: number | null;
  scrollObjetivoAbajoPx: number | null;
}

const TOLERANCIA_BORDE_PX = 8;

/**
 * Cuenta cuántos bloques quedan completamente fuera del recorte vertical visible
 * (por encima o por debajo) y devuelve las coordenadas scrollTop óptimas para saltar a ellos.
 */
export function calcularBloquesFueraDeVista(
  bloques: BloqueHorarioBase[],
  horaMin: string,
  scrollTop: number,
  alturaViewportBody: number
): BloquesFueraDeVista {
  if (bloques.length === 0 || alturaViewportBody <= 0) {
    return {
      cantidadArriba: 0,
      cantidadAbajo: 0,
      scrollObjetivoArribaPx: null,
      scrollObjetivoAbajoPx: null,
    };
  }

  const minGrid = convertirHoraAMinutos(horaMin);
  const limiteSuperior = scrollTop + TOLERANCIA_BORDE_PX;
  const limiteInferior = scrollTop + alturaViewportBody - TOLERANCIA_BORDE_PX;

  let cantidadArriba = 0;
  let cantidadAbajo = 0;
  let minTopArriba = Number.POSITIVE_INFINITY;
  let minTopAbajo = Number.POSITIVE_INFINITY;

  for (const bloque of bloques) {
    const ini = convertirHoraAMinutos(bloque.horaInicio);
    const fin = convertirHoraAMinutos(bloque.horaFin);
    const topPx = Math.max(0, (ini - minGrid) * PIXELES_POR_MINUTO);
    const heightPx = Math.max(ALTURA_MINIMA_BLOQUE_PX, (fin - ini) * PIXELES_POR_MINUTO);
    const bottomPx = topPx + heightPx;

    if (bottomPx <= limiteSuperior) {
      cantidadArriba += 1;
      if (topPx < minTopArriba) minTopArriba = topPx;
    } else if (topPx >= limiteInferior) {
      cantidadAbajo += 1;
      if (topPx < minTopAbajo) minTopAbajo = topPx;
    }
  }

  return {
    cantidadArriba,
    cantidadAbajo,
    scrollObjetivoArribaPx: Number.isFinite(minTopArriba)
      ? Math.max(0, Math.round(minTopArriba - MARGEN_SCROLL_INICIAL_MIN * PIXELES_POR_MINUTO))
      : null,
    scrollObjetivoAbajoPx: Number.isFinite(minTopAbajo)
      ? Math.max(0, Math.round(minTopAbajo - MARGEN_SCROLL_INICIAL_MIN * PIXELES_POR_MINUTO))
      : null,
  };
}

/**
 * Calcula el desplazamiento vertical y la altura en píxeles de un bloque horario
 * usando PIXELES_POR_MINUTO respecto a horaMinGrid.
 */
export function calcularPosicionY(
  horaInicio: string,
  horaFin: string,
  horaMinGrid: string
): EstiloPosicionY {
  const minGrid = convertirHoraAMinutos(horaMinGrid);
  const minInicio = convertirHoraAMinutos(horaInicio);
  const minFin = convertirHoraAMinutos(horaFin);

  const topPx = Math.max(0, (minInicio - minGrid) * PIXELES_POR_MINUTO);
  const duracionPx = Math.max(ALTURA_MINIMA_BLOQUE_PX, (minFin - minInicio) * PIXELES_POR_MINUTO);

  return {
    top: `${topPx}px`,
    height: `${duracionPx}px`,
  };
}

/**
 * Genera la lista de horas enteras que componen el eje Y desde horaMin hasta horaMax (inclusive).
 */
export function generarHorasEje(horaMin: string, horaMax: string): string[] {
  const inicio = Math.floor(convertirHoraAMinutos(horaMin) / 60);
  const fin = Math.ceil(convertirHoraAMinutos(horaMax) / 60);
  const horas: string[] = [];
  for (let h = inicio; h <= fin; h += 1) {
    horas.push(formatearHoraEntera(h));
  }
  return horas;
}

function seSolapanVigencias(a: GrupoHorarioDto, b: GrupoHorarioDto): boolean {
  const iniA = a.fechaInicioVigencia?.slice(0, 10) ?? '0000-01-01';
  const finA = a.fechaFinVigencia ? a.fechaFinVigencia.slice(0, 10) : '9999-12-31';
  const iniB = b.fechaInicioVigencia?.slice(0, 10) ?? '0000-01-01';
  const finB = b.fechaFinVigencia ? b.fechaFinVigencia.slice(0, 10) : '9999-12-31';
  return iniA <= finB && iniB <= finA;
}

/**
 * Detecta solapamientos dentro de un mismo día diferenciando conflictos de pista
 * (misma pista física) de simultaneidad de monitor (pistas distintas).
 */
export function detectarConflictosDia(
  gruposDia: GrupoHorarioDto[]
): Map<number, TipoConflictoHorario> {
  const conflictos = new Map<number, TipoConflictoHorario>();

  for (let i = 0; i < gruposDia.length; i += 1) {
    const a = gruposDia[i];
    const iniA = convertirHoraAMinutos(a.horaInicio);
    const finA = convertirHoraAMinutos(a.horaFin);

    for (let j = i + 1; j < gruposDia.length; j += 1) {
      const b = gruposDia[j];
      const iniB = convertirHoraAMinutos(b.horaInicio);
      const finB = convertirHoraAMinutos(b.horaFin);

      const solapanHora = iniA < finB && iniB < finA;
      if (!solapanHora || !seSolapanVigencias(a, b)) continue;

      const severidad: TipoConflictoHorario = a.pistaId === b.pistaId ? 'pista' : 'monitor';
      if (conflictos.get(a.id) !== 'pista') conflictos.set(a.id, severidad);
      if (conflictos.get(b.id) !== 'pista') conflictos.set(b.id, severidad);
    }
  }

  return conflictos;
}

/**
 * Reparte en carriles horizontales los bloques solapados dentro de un mismo día
 * para que nunca se tapen visualmente en el Time-Grid.
 */
export function calcularCarrilesSolapamiento<T extends BloqueHorarioBase>(
  bloquesDia: T[]
): Map<number, CarrilSolapamiento> {
  const resultado = new Map<number, CarrilSolapamiento>();
  if (bloquesDia.length === 0) return resultado;

  const ordenados = [...bloquesDia].sort(
    (a, b) =>
      convertirHoraAMinutos(a.horaInicio) - convertirHoraAMinutos(b.horaInicio) ||
      convertirHoraAMinutos(b.horaFin) - convertirHoraAMinutos(a.horaFin)
  );

  // Agrupar en clústeres de bloques que se solapan transitivamente
  let cluster: T[] = [];
  let maxFinCluster = -1;

  const asignarCluster = (items: T[]) => {
    const finPorColumna: number[] = [];
    const colPorGrupo = new Map<number, number>();

    for (const item of items) {
      const ini = convertirHoraAMinutos(item.horaInicio);
      const fin = convertirHoraAMinutos(item.horaFin);

      let colAsignada = finPorColumna.findIndex((finCol) => finCol <= ini);
      if (colAsignada === -1) {
        colAsignada = finPorColumna.length;
        finPorColumna.push(fin);
      } else {
        finPorColumna[colAsignada] = fin;
      }
      colPorGrupo.set(item.id, colAsignada);
    }

    const totalCols = Math.max(1, finPorColumna.length);
    for (const item of items) {
      resultado.set(item.id, {
        col: colPorGrupo.get(item.id) ?? 0,
        totalCols,
      });
    }
  };

  for (const grupo of ordenados) {
    const ini = convertirHoraAMinutos(grupo.horaInicio);
    const fin = convertirHoraAMinutos(grupo.horaFin);

    if (cluster.length === 0 || ini < maxFinCluster) {
      cluster.push(grupo);
      maxFinCluster = Math.max(maxFinCluster, fin);
    } else {
      asignarCluster(cluster);
      cluster = [grupo];
      maxFinCluster = fin;
    }
  }

  if (cluster.length > 0) {
    asignarCluster(cluster);
  }

  return resultado;
}

/**
 * Agrupa los grupos horarios de un día concreto (1-7) por pista.id,
 * garantizando una entrada por cada pista física aunque esté libre todo el día.
 */
export function agruparPorPistaYDia(
  grupos: GrupoHorarioDto[],
  pistas: Pick<PistaDto, 'id'>[],
  diaSemanaActivo: number
): Map<number, GrupoHorarioDto[]> {
  const mapa = new Map<number, GrupoHorarioDto[]>();

  for (const pista of pistas) {
    mapa.set(pista.id, []);
  }

  for (const grupo of grupos) {
    if (grupo.diaSemana !== diaSemanaActivo) continue;
    const existentes = mapa.get(grupo.pistaId);
    if (existentes) {
      existentes.push(grupo);
    } else {
      mapa.set(grupo.pistaId, [grupo]);
    }
  }

  for (const [pistaId, lista] of mapa.entries()) {
    lista.sort(
      (a, b) => convertirHoraAMinutos(a.horaInicio) - convertirHoraAMinutos(b.horaInicio)
    );
    mapa.set(pistaId, lista);
  }

  return mapa;
}
