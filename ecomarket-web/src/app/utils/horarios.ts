import { Establecimiento, Horario } from '../models/establecimiento';

export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Dia ISO: 1 = lunes ... 7 = domingo. */
export function diaIso(fecha: Date): number {
  return ((fecha.getDay() + 6) % 7) + 1;
}

export function horaCorta(hora: string): string {
  return hora.slice(0, 5);
}

/** Texto corto del estado: "Abierto · cierra 21:00", "Cerrado · abre mañana 09:00"... */
export function resumenHorario(establecimiento: Establecimiento, ahora = new Date()): string {
  const horarios = establecimiento.horarios ?? [];
  if (!horarios.length || establecimiento.abiertoAhora === null || establecimiento.abiertoAhora === undefined) {
    return 'Horario no informado';
  }
  const hoy = diaIso(ahora);
  const deHoy = horarios.find(item => item.diaSemana === hoy);
  if (establecimiento.abiertoAhora && deHoy) {
    return `Abierto · cierra ${horaCorta(deHoy.horaCierre)}`;
  }
  const hora = ahora.toTimeString().slice(0, 5);
  if (deHoy && hora < horaCorta(deHoy.horaApertura)) {
    return `Cerrado · abre hoy ${horaCorta(deHoy.horaApertura)}`;
  }
  const proximo = proximoHorario(horarios, hoy);
  if (!proximo) return 'Cerrado';
  const cuando = proximo.diaSemana === (hoy % 7) + 1 ? 'mañana' : DIAS_SEMANA[proximo.diaSemana - 1].toLowerCase();
  return `Cerrado · abre ${cuando} ${horaCorta(proximo.horaApertura)}`;
}

function proximoHorario(horarios: Horario[], hoy: number): Horario | undefined {
  for (let paso = 1; paso <= 7; paso++) {
    const dia = ((hoy - 1 + paso) % 7) + 1;
    const encontrado = horarios.find(item => item.diaSemana === dia);
    if (encontrado) return encontrado;
  }
  return undefined;
}

/** Semana completa para mostrar en tabla, con los dias sin horario marcados como cerrados. */
export function semanaCompleta(horarios: Horario[] = []): { dia: number; nombre: string; horario?: Horario }[] {
  return DIAS_SEMANA.map((nombre, indice) => ({
    dia: indice + 1,
    nombre,
    horario: horarios.find(item => item.diaSemana === indice + 1)
  }));
}
