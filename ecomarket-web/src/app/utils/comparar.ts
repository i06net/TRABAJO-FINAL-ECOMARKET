import { Publicacion } from '../models/publicacion';

export type Mejor = 'menor' | 'mayor' | null;

export interface FilaComparacion {
  clave: keyof Publicacion;
  etiqueta: string;
  unidad: string;
  mejor: Mejor;
}

/** Filas nutricionales: "menor" significa que el valor mas bajo es la opcion mas saludable. */
export const FILAS_NUTRICION: FilaComparacion[] = [
  { clave: 'calorias', etiqueta: 'Calorías', unidad: 'kcal', mejor: null },
  { clave: 'proteinas', etiqueta: 'Proteínas', unidad: 'g', mejor: 'mayor' },
  { clave: 'carbohidratos', etiqueta: 'Carbohidratos', unidad: 'g', mejor: null },
  { clave: 'azucares', etiqueta: 'Azúcares', unidad: 'g', mejor: 'menor' },
  { clave: 'grasas', etiqueta: 'Grasas', unidad: 'g', mejor: 'menor' },
  { clave: 'fibra', etiqueta: 'Fibra', unidad: 'g', mejor: 'mayor' },
  { clave: 'sodio', etiqueta: 'Sodio', unidad: 'mg', mejor: 'menor' }
];

/** Indice (0 o 1) del producto con el mejor valor, o null si empatan o falta un dato. */
export function ganador(valores: (number | null | undefined)[], mejor: Mejor): number | null {
  if (!mejor || valores.length !== 2) return null;
  const [a, b] = valores;
  if (a === null || a === undefined || b === null || b === undefined || a === b) return null;
  if (mejor === 'menor') return a < b ? 0 : 1;
  return a > b ? 0 : 1;
}

/** Los valores solo son comparables si ambos productos usan la misma base (porción, 100 g o 100 ml). */
export function basesComparables(a: Publicacion, b: Publicacion): boolean {
  return Boolean(a.baseNutricional && a.baseNutricional === b.baseNutricional);
}
