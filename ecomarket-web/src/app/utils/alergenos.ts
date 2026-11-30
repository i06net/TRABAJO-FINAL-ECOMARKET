import { Restriccion } from '../models/perfil';
import { Publicacion } from '../models/publicacion';

export interface Conflicto {
  nombre: string;
  relacion: 'contiene' | 'puede_contener';
  tipo: Restriccion['tipo'];
}

/** Alergenos declarados por la publicacion que chocan con las restricciones del usuario. */
export function conflictosAlergenos(publicacion: Publicacion, restricciones: Restriccion[]): Conflicto[] {
  if (!restricciones.length || !publicacion.alergenos?.length) return [];
  const porId = new Map(restricciones.map(item => [item.alergenoId, item]));
  return publicacion.alergenos
    .filter(declarado => porId.has(declarado.id))
    .map(declarado => ({
      nombre: declarado.nombre,
      relacion: declarado.relacion,
      tipo: porId.get(declarado.id)!.tipo
    }))
    .sort((a, b) => (a.relacion === b.relacion ? a.nombre.localeCompare(b.nombre) : a.relacion === 'contiene' ? -1 : 1));
}

/** Texto para la alerta: "Contiene Gluten (tu alergia)". */
export function textoConflicto(conflicto: Conflicto): string {
  const verbo = conflicto.relacion === 'contiene' ? 'Contiene' : 'Puede contener';
  return `${verbo} ${conflicto.nombre.toLocaleLowerCase()} · tu ${conflicto.tipo}`;
}
