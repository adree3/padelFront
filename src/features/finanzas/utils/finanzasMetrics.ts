import type { AlumnoDto } from '@/features/alumnos/hooks/useAlumnos';

export interface DeudorUnidadFamiliar {
  titular: AlumnoDto;
  deudaTotal: number;
  dependientes: AlumnoDto[];
  cantidadDependientes: number;
  esUnidadFamiliar: boolean;
}

export interface ResumenDeudoresFamiliares {
  totalDeuda: number;
  totalTitularesConDeuda: number;
  totalUnidadesFamiliares: number;
}

function redondearCentimos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Devuelve el titular financiero efectivo de un alumno:
 * si tiene un responsablePagoId activo dentro de la lista, retorna a ese pagador;
 * en caso contrario, retorna al propio alumno.
 */
export function resolverTitularPagador(
  alumno: AlumnoDto,
  alumnosPorId: Map<number, AlumnoDto>
): AlumnoDto {
  if (alumno.responsablePagoId !== null && alumno.responsablePagoId !== undefined) {
    const responsable = alumnosPorId.get(alumno.responsablePagoId);
    if (responsable) {
      return responsable;
    }
  }
  return alumno;
}

/**
 * Agrupa los alumnos con deuda (saldoActual < 0) respetando la unidad familiar:
 * consolida cualquier saldo deudor en el titular responsablePagoId, adjunta los
 * dependientes a su cargo y ordena de mayor a menor deuda.
 */
export function agruparDeudoresPorUnidadFamiliar(alumnos: AlumnoDto[]): DeudorUnidadFamiliar[] {
  const alumnosPorId = new Map<number, AlumnoDto>();
  for (const alumno of alumnos) {
    alumnosPorId.set(alumno.id, alumno);
  }

  const dependientesPorTitularId = new Map<number, AlumnoDto[]>();
  for (const alumno of alumnos) {
    if (alumno.responsablePagoId !== null && alumnosPorId.has(alumno.responsablePagoId)) {
      const lista = dependientesPorTitularId.get(alumno.responsablePagoId);
      if (lista) {
        lista.push(alumno);
      } else {
        dependientesPorTitularId.set(alumno.responsablePagoId, [alumno]);
      }
    }
  }

  const deudaPorTitularId = new Map<number, number>();
  for (const alumno of alumnos) {
    const saldo = Number(alumno.saldoActual ?? 0);
    if (saldo >= 0) continue;

    const titular = resolverTitularPagador(alumno, alumnosPorId);
    const deudaActual = deudaPorTitularId.get(titular.id) ?? 0;
    deudaPorTitularId.set(titular.id, redondearCentimos(deudaActual + Math.abs(saldo)));
  }

  const resultado: DeudorUnidadFamiliar[] = [];
  for (const [titularId, deudaTotal] of deudaPorTitularId.entries()) {
    if (deudaTotal <= 0) continue;
    const titular = alumnosPorId.get(titularId);
    if (!titular) continue;

    const dependientes = [...(dependientesPorTitularId.get(titularId) ?? [])].sort((a, b) =>
      `${a.nombre} ${a.apellidos}`.localeCompare(`${b.nombre} ${b.apellidos}`, 'es')
    );

    resultado.push({
      titular,
      deudaTotal,
      dependientes,
      cantidadDependientes: dependientes.length,
      esUnidadFamiliar: dependientes.length > 0,
    });
  }

  return resultado.sort((a, b) => {
    if (b.deudaTotal !== a.deudaTotal) return b.deudaTotal - a.deudaTotal;
    return `${a.titular.nombre} ${a.titular.apellidos}`.localeCompare(
      `${b.titular.nombre} ${b.titular.apellidos}`,
      'es'
    );
  });
}

/**
 * Calcula los agregados globales de la cartera de deudores por unidad familiar.
 */
export function calcularResumenDeudores(
  deudores: DeudorUnidadFamiliar[]
): ResumenDeudoresFamiliares {
  let totalDeuda = 0;
  let totalUnidadesFamiliares = 0;

  for (const deudor of deudores) {
    totalDeuda += deudor.deudaTotal;
    if (deudor.esUnidadFamiliar) {
      totalUnidadesFamiliares += 1;
    }
  }

  return {
    totalDeuda: redondearCentimos(totalDeuda),
    totalTitularesConDeuda: deudores.length,
    totalUnidadesFamiliares,
  };
}

/**
 * Devuelve el mes actual o de una fecha dada en formato YYYY-MM para el endpoint /resumen.
 */
export function obtenerMesIso(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${anio}-${mes}`;
}
