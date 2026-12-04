import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';
import type { PistaDto } from '@/features/instalaciones/hooks/useInstalaciones';

export const PIXELES_POR_MINUTO = 1.5;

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

const HORA_MIN_FALLBACK = '09:00';
const HORA_MAX_FALLBACK = '22:00';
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
 * Calcula el rango horario del Time-Grid redondeando hacia abajo la hora mínima
 * y hacia arriba la máxima. Si no hay grupos, devuelve el fallback '09:00' a '22:00'.
 */
export function calcularRangoHorario(grupos: GrupoHorarioDto[]): RangoHorarioGrid {
  if (grupos.length === 0) {
    return { horaMin: HORA_MIN_FALLBACK, horaMax: HORA_MAX_FALLBACK };
  }

  let minMinutos = Number.POSITIVE_INFINITY;
  let maxMinutos = Number.NEGATIVE_INFINITY;

  for (const grupo of grupos) {
    const ini = convertirHoraAMinutos(grupo.horaInicio);
    const fin = convertirHoraAMinutos(grupo.horaFin);
    if (ini < minMinutos) minMinutos = ini;
    if (fin > maxMinutos) maxMinutos = fin;
  }

  if (!Number.isFinite(minMinutos) || !Number.isFinite(maxMinutos)) {
    return { horaMin: HORA_MIN_FALLBACK, horaMax: HORA_MAX_FALLBACK };
  }

  const horaInicioEntera = Math.max(0, Math.floor(minMinutos / 60));
  const horaFinEntera = Math.min(24, Math.max(horaInicioEntera + 2, Math.ceil(maxMinutos / 60)));

  return {
    horaMin: formatearHoraEntera(horaInicioEntera),
    horaMax: formatearHoraEntera(horaFinEntera),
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
export function calcularCarrilesSolapamiento(
  gruposDia: GrupoHorarioDto[]
): Map<number, CarrilSolapamiento> {
  const resultado = new Map<number, CarrilSolapamiento>();
  if (gruposDia.length === 0) return resultado;

  const ordenados = [...gruposDia].sort(
    (a, b) =>
      convertirHoraAMinutos(a.horaInicio) - convertirHoraAMinutos(b.horaInicio) ||
      convertirHoraAMinutos(b.horaFin) - convertirHoraAMinutos(a.horaFin)
  );

  // Agrupar en clústeres de bloques que se solapan transitivamente
  let cluster: GrupoHorarioDto[] = [];
  let maxFinCluster = -1;

  const asignarCluster = (items: GrupoHorarioDto[]) => {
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
