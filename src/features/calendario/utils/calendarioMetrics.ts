import type {
  AsistenciaSesionDto,
  EstadoAsistencia,
  EstadoSesion,
  SesionClaseDto,
} from '@/features/calendario/hooks/useSesiones';

export interface MetricasCalendario {
  totalSesiones: number;
  programadas: number;
  impartidas: number;
  canceladas: number;
  canceladasLluvia: number;
  canceladasProfe: number;
  festivos: number;
  plazasTotales: number;
  plazasOcupadas: number;
  huecosLibres: number;
  asistenciasAsistidas: number;
  asistenciasConfirmadas: number;
  faltasConAviso: number;
  faltasSinAviso: number;
  recuperacionesColocadas: number;
  invitados: number;
  tasaOcupacion: number;
  tasaAsistencia: number;
}

const ESTADOS_CANCELADOS: ReadonlySet<EstadoSesion> = new Set([
  'CANCELADA_LLUVIA',
  'CANCELADA_PROFE',
  'FESTIVO',
]);

const ESTADOS_PLAZA_OCUPADA: ReadonlySet<EstadoAsistencia> = new Set([
  'CONFIRMADO',
  'ASISTIO',
]);

export function esSesionCancelada(estado: EstadoSesion): boolean {
  return ESTADOS_CANCELADOS.has(estado);
}

export function esAsistenciaActivaEnPista(asistencia: AsistenciaSesionDto): boolean {
  return ESTADOS_PLAZA_OCUPADA.has(asistencia.estadoAsistencia);
}

export function obtenerCapacidadSesion(sesion: SesionClaseDto): number {
  return Math.max(1, sesion.capacidad ?? 4);
}

export function obtenerTituloSesion(sesion: SesionClaseDto): string {
  if (sesion.titulo && sesion.titulo.trim() !== '') {
    return sesion.titulo.trim();
  }
  if (sesion.grupoHorarioNombre && sesion.grupoHorarioNombre.trim() !== '') {
    return sesion.grupoHorarioNombre.trim();
  }
  return 'Clase Suelta';
}

export function obtenerPosicionesOcupadas(sesion: SesionClaseDto): number[] {
  return (sesion.asistencias ?? [])
    .filter(esAsistenciaActivaEnPista)
    .map((asistencia) => asistencia.posicionPista)
    .sort((a, b) => a - b);
}

export function contarPlazasOcupadas(sesion: SesionClaseDto): number {
  return (sesion.asistencias ?? []).filter(esAsistenciaActivaEnPista).length;
}

export function contarHuecosLibres(sesion: SesionClaseDto): number {
  if (esSesionCancelada(sesion.estado)) {
    return 0;
  }
  const capacidad = obtenerCapacidadSesion(sesion);
  const ocupadas = contarPlazasOcupadas(sesion);
  return Math.max(0, capacidad - ocupadas);
}

/**
 * Agrupa las sesiones por fecha ISO (YYYY-MM-DD), ordenando las claves cronológicamente
 * y cada día por horaInicio ascendente (y pistaNombre como desempate).
 */
export function agruparSesionesPorFecha(
  sesiones: SesionClaseDto[]
): Map<string, SesionClaseDto[]> {
  const ordenadas = [...sesiones].sort((a, b) => {
    const cmpFecha = a.fecha.localeCompare(b.fecha);
    if (cmpFecha !== 0) return cmpFecha;
    const cmpHora = a.horaInicio.localeCompare(b.horaInicio);
    if (cmpHora !== 0) return cmpHora;
    return a.pistaNombre.localeCompare(b.pistaNombre);
  });

  const mapa = new Map<string, SesionClaseDto[]>();
  for (const sesion of ordenadas) {
    const claveFecha = sesion.fecha.slice(0, 10);
    const lista = mapa.get(claveFecha);
    if (lista) {
      lista.push(sesion);
    } else {
      mapa.set(claveFecha, [sesion]);
    }
  }
  return mapa;
}

/**
 * Calcula los KPIs operativos para un conjunto de sesiones (un día concreto o un rango).
 * Las sesiones canceladas o festivas no suman plazas totales ni huecos libres.
 */
export function calcularKpisDiarios(sesiones: SesionClaseDto[]): MetricasCalendario {
  let programadas = 0;
  let impartidas = 0;
  let canceladasLluvia = 0;
  let canceladasProfe = 0;
  let festivos = 0;

  let plazasTotales = 0;
  let plazasOcupadas = 0;
  let huecosLibres = 0;

  let asistenciasAsistidas = 0;
  let asistenciasConfirmadas = 0;
  let faltasConAviso = 0;
  let faltasSinAviso = 0;
  let recuperacionesColocadas = 0;
  let invitados = 0;

  for (const sesion of sesiones) {
    switch (sesion.estado) {
      case 'PROGRAMADA':
        programadas += 1;
        break;
      case 'IMPARTIDA':
        impartidas += 1;
        break;
      case 'CANCELADA_LLUVIA':
        canceladasLluvia += 1;
        break;
      case 'CANCELADA_PROFE':
        canceladasProfe += 1;
        break;
      case 'FESTIVO':
        festivos += 1;
        break;
    }

    const cancelada = esSesionCancelada(sesion.estado);
    if (!cancelada) {
      const capacidad = obtenerCapacidadSesion(sesion);
      const ocupadasSesion = contarPlazasOcupadas(sesion);
      plazasTotales += capacidad;
      plazasOcupadas += ocupadasSesion;
      huecosLibres += Math.max(0, capacidad - ocupadasSesion);
    }

    for (const asistencia of sesion.asistencias ?? []) {
      if (asistencia.estadoAsistencia === 'ASISTIO') {
        asistenciasAsistidas += 1;
      } else if (asistencia.estadoAsistencia === 'CONFIRMADO') {
        asistenciasConfirmadas += 1;
      } else if (asistencia.estadoAsistencia === 'FALTA_CON_AVISO') {
        faltasConAviso += 1;
      } else if (asistencia.estadoAsistencia === 'FALTA_SIN_AVISO') {
        faltasSinAviso += 1;
      }

      if (!cancelada && esAsistenciaActivaEnPista(asistencia)) {
        if (asistencia.rolEnSesion === 'RECUPERACION') {
          recuperacionesColocadas += 1;
        } else if (asistencia.rolEnSesion === 'INVITADO') {
          invitados += 1;
        }
      }
    }
  }

  const canceladas = canceladasLluvia + canceladasProfe + festivos;
  const tasaOcupacion =
    plazasTotales > 0 ? Math.round((plazasOcupadas / plazasTotales) * 100) : 0;

  const totalResueltas = asistenciasAsistidas + faltasConAviso + faltasSinAviso;
  const tasaAsistencia =
    totalResueltas > 0 ? Math.round((asistenciasAsistidas / totalResueltas) * 100) : 0;

  return {
    totalSesiones: sesiones.length,
    programadas,
    impartidas,
    canceladas,
    canceladasLluvia,
    canceladasProfe,
    festivos,
    plazasTotales,
    plazasOcupadas,
    huecosLibres,
    asistenciasAsistidas,
    asistenciasConfirmadas,
    faltasConAviso,
    faltasSinAviso,
    recuperacionesColocadas,
    invitados,
    tasaOcupacion,
    tasaAsistencia,
  };
}

/**
 * Calcula un mapa de KPIs diarios indexado por fecha ISO (YYYY-MM-DD).
 */
export function calcularMapaKpisPorFecha(
  sesiones: SesionClaseDto[]
): Map<string, MetricasCalendario> {
  const agrupadas = agruparSesionesPorFecha(sesiones);
  const resultado = new Map<string, MetricasCalendario>();
  for (const [fecha, lista] of agrupadas.entries()) {
    resultado.set(fecha, calcularKpisDiarios(lista));
  }
  return resultado;
}
