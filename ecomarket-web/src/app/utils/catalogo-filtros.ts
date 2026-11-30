import { Establecimiento } from '../models/establecimiento';
import { Publicacion } from '../models/publicacion';
import { Coordenadas, distanciaKm } from './distancia';

export type Orden = 'nombre' | 'distancia' | 'precio_asc' | 'precio_desc' | 'calificacion';

export interface FiltrosAvanzados {
  etiqueta: string;          // '' = todas
  sinAlergenoId: number | null; // excluye publicaciones que contienen o pueden contener este alergeno
  precioMin: number | null;
  precioMax: number | null;
  soloAbiertos: boolean;
}

export const FILTROS_VACIOS: FiltrosAvanzados = {
  etiqueta: '',
  sinAlergenoId: null,
  precioMin: null,
  precioMax: null,
  soloAbiertos: false
};

export function cumpleFiltrosPublicacion(publicacion: Publicacion, filtros: FiltrosAvanzados): boolean {
  if (filtros.etiqueta && !(publicacion.etiquetas ?? []).includes(filtros.etiqueta)) return false;
  if (filtros.sinAlergenoId !== null &&
    (publicacion.alergenos ?? []).some(alergeno => alergeno.id === filtros.sinAlergenoId)) return false;
  if (filtros.precioMin !== null || filtros.precioMax !== null) {
    if (publicacion.precio === null) return false;
    if (filtros.precioMin !== null && publicacion.precio < filtros.precioMin) return false;
    if (filtros.precioMax !== null && publicacion.precio > filtros.precioMax) return false;
  }
  return true;
}

export function cumpleFiltrosEstablecimiento(establecimiento: Establecimiento, filtros: FiltrosAvanzados): boolean {
  return !filtros.soloAbiertos || establecimiento.abiertoAhora === true;
}

/** Distancia al establecimiento o Infinity si no hay coordenadas. */
export function distanciaA(establecimiento: Establecimiento | undefined, origen: Coordenadas | null): number {
  if (!origen || !establecimiento || establecimiento.latitud === null || establecimiento.longitud === null) {
    return Number.POSITIVE_INFINITY;
  }
  return distanciaKm(origen, { latitud: establecimiento.latitud, longitud: establecimiento.longitud });
}

function porCalificacion(a?: number | null, b?: number | null): number {
  return (b ?? -1) - (a ?? -1);
}

export function ordenarPublicaciones(
  publicaciones: Publicacion[],
  orden: Orden,
  establecimientos: Map<number, Establecimiento>,
  origen: Coordenadas | null
): Publicacion[] {
  const copia = [...publicaciones];
  const nombre = (a: Publicacion, b: Publicacion) => a.nombre.localeCompare(b.nombre);
  switch (orden) {
    case 'distancia':
      return copia.sort((a, b) =>
        distanciaA(establecimientos.get(a.establecimientoId), origen) -
        distanciaA(establecimientos.get(b.establecimientoId), origen) || nombre(a, b));
    case 'precio_asc':
      return copia.sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity) || nombre(a, b));
    case 'precio_desc':
      return copia.sort((a, b) => (b.precio ?? -Infinity) - (a.precio ?? -Infinity) || nombre(a, b));
    case 'calificacion':
      return copia.sort((a, b) => porCalificacion(a.calificacionPromedio, b.calificacionPromedio) || nombre(a, b));
    default:
      return copia.sort(nombre);
  }
}

export function ordenarEstablecimientos(
  establecimientos: Establecimiento[],
  orden: Orden,
  origen: Coordenadas | null
): Establecimiento[] {
  const copia = [...establecimientos];
  const nombre = (a: Establecimiento, b: Establecimiento) => a.nombre.localeCompare(b.nombre);
  if (orden === 'distancia') {
    return copia.sort((a, b) => distanciaA(a, origen) - distanciaA(b, origen) || nombre(a, b));
  }
  if (orden === 'calificacion') {
    return copia.sort((a, b) => porCalificacion(a.calificacionPromedio, b.calificacionPromedio) || nombre(a, b));
  }
  if (orden === 'precio_asc') {
    return copia.sort((a, b) => (a.rangoPrecio ?? 9) - (b.rangoPrecio ?? 9) || nombre(a, b));
  }
  if (orden === 'precio_desc') {
    return copia.sort((a, b) => (b.rangoPrecio ?? 0) - (a.rangoPrecio ?? 0) || nombre(a, b));
  }
  return copia.sort(nombre);
}
