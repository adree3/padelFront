import type { GrupoHorarioDto } from '@/features/agenda/hooks/useGrupos';

export interface MetricasGlobalesAgenda {
  ingresoSemanalTotal: number;
  ingresoMensualEstimado: number;
  tasaOcupacion: number;
  plazasOcupadas: number;
  capacidadTotal: number;
  plazasLibres: number;
  lucroCesanteSemanal: number;
  horasSemanalesMonitor: number;
}

const SEMANAS_MES_CONSERVADOR = 4;

export function obtenerFechaHoyIso(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function normalizarFechaReferencia(fechaReferencia?: string | Date): string {
  if (!fechaReferencia) {
    return obtenerFechaHoyIso();
  }
  return fechaReferencia instanceof Date
    ? obtenerFechaHoyIso(fechaReferencia)
    : fechaReferencia.slice(0, 10);
}

function convertirHoraAMinutos(hora: string): number {
  const [horasStr = '0', minutosStr = '0'] = hora.split(':');
  const horas = Number(horasStr);
  const minutos = Number(minutosStr);
  if (Number.isNaN(horas) || Number.isNaN(minutos)) {
    return 0;
  }
  return horas * 60 + minutos;
}

export function calcularDuracionHoras(horaInicio: string, horaFin: string): number {
  const diffMinutos = convertirHoraAMinutos(horaFin) - convertirHoraAMinutos(horaInicio);
  return diffMinutos > 0 ? diffMinutos / 60 : 0;
}

/**
 * Filtra los grupos cuya vigencia incluye la fecha de referencia (YYYY-MM-DD).
 * Un valor fechaFinVigencia === null se interpreta como vigencia indefinida (+∞).
 */
export function filtrarGruposVigentes(
  grupos: GrupoHorarioDto[],
  fechaReferencia?: string | Date
): GrupoHorarioDto[] {
  const fechaRef = normalizarFechaReferencia(fechaReferencia);

  return grupos.filter((grupo) => {
    const inicio = grupo.fechaInicioVigencia?.slice(0, 10) ?? '';
    const fin = grupo.fechaFinVigencia ? grupo.fechaFinVigencia.slice(0, 10) : null;

    if (!inicio) {
      return true;
    }

    const cumpleInicio = inicio <= fechaRef;
    const cumpleFin = fin === null || fin >= fechaRef;
    return cumpleInicio && cumpleFin;
  });
}

/**
 * Calcula el ingreso semanal real de un grupo horario en función de su
 * modalidadCobro (POR_ALUMNO vs PISTA_DIVIDIDA), precioReferencia y
 * los posibles precioPersonalizado de cada alumno fijo.
 */
export function calcularIngresoSemanal(grupo: GrupoHorarioDto): number {
  const alumnos = grupo.alumnosFijos ?? [];
  const totalAlumnos = alumnos.length;
  const precioRef = Number(grupo.precioReferencia ?? 0);

  if (totalAlumnos === 0) {
    return 0;
  }

  if (grupo.modalidadCobro === 'PISTA_DIVIDIDA') {
    const parteBasePorAlumno = precioRef / totalAlumnos;
    return alumnos.reduce((acumulado, alumno) => {
      const importeAlumno =
        alumno.precioPersonalizado !== null && alumno.precioPersonalizado !== undefined
          ? Number(alumno.precioPersonalizado)
          : parteBasePorAlumno;
      return acumulado + importeAlumno;
    }, 0);
  }

  // Modalidad POR_ALUMNO
  return alumnos.reduce((acumulado, alumno) => {
    const importeAlumno =
      alumno.precioPersonalizado !== null && alumno.precioPersonalizado !== undefined
        ? Number(alumno.precioPersonalizado)
        : precioRef;
    return acumulado + importeAlumno;
  }, 0);
}

/**
 * Calcula el ingreso semanal potencial perdido por huecos libres en el grupo.
 */
export function calcularLucroCesanteGrupo(grupo: GrupoHorarioDto): number {
  const capacidad = Math.max(0, Number(grupo.capacidad ?? 0));
  const ocupadas = (grupo.alumnosFijos ?? []).length;
  const precioRef = Number(grupo.precioReferencia ?? 0);

  if (grupo.modalidadCobro === 'PISTA_DIVIDIDA') {
    return ocupadas === 0 ? precioRef : 0;
  }

  const huecosLibres = Math.max(0, capacidad - ocupadas);
  return huecosLibres * precioRef;
}

/**
 * Agrega todas las métricas ejecutivas globales sobre la lista de grupos recibida.
 */
export function calcularMetricasGlobales(
  grupos: GrupoHorarioDto[]
): MetricasGlobalesAgenda {
  let ingresoSemanalTotal = 0;
  let plazasOcupadas = 0;
  let capacidadTotal = 0;
  let lucroCesanteSemanal = 0;
  let horasSemanalesMonitor = 0;

  for (const grupo of grupos) {
    const capacidad = Math.max(0, Number(grupo.capacidad ?? 0));
    const ocupadas = (grupo.alumnosFijos ?? []).length;

    ingresoSemanalTotal += calcularIngresoSemanal(grupo);
    plazasOcupadas += ocupadas;
    capacidadTotal += capacidad;
    lucroCesanteSemanal += calcularLucroCesanteGrupo(grupo);
    horasSemanalesMonitor += calcularDuracionHoras(grupo.horaInicio, grupo.horaFin);
  }

  const plazasLibres = Math.max(0, capacidadTotal - plazasOcupadas);
  const tasaOcupacion =
    capacidadTotal > 0 ? Math.round((plazasOcupadas / capacidadTotal) * 1000) / 10 : 0;

  return {
    ingresoSemanalTotal: Math.round(ingresoSemanalTotal * 100) / 100,
    ingresoMensualEstimado:
      Math.round(ingresoSemanalTotal * SEMANAS_MES_CONSERVADOR * 100) / 100,
    tasaOcupacion,
    plazasOcupadas,
    capacidadTotal,
    plazasLibres,
    lucroCesanteSemanal: Math.round(lucroCesanteSemanal * 100) / 100,
    horasSemanalesMonitor: Math.round(horasSemanalesMonitor * 100) / 100,
  };
}
