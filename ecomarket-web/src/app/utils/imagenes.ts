import { Establecimiento } from '../models/establecimiento';
import { Publicacion } from '../models/publicacion';

/** Imagen de la publicacion o una ilustracion de respaldo segun su nombre. */
export function imagenPublicacion(publicacion: Publicacion): string {
  if (publicacion.imagenes?.length) return publicacion.imagenes[0];
  const nombre = publicacion.nombre.toLocaleLowerCase();
  if (nombre.includes('granola')) return '/assets/9e565.png';
  if (nombre.includes('yogur') || nombre.includes('yogurt')) return '/assets/d78d3.png';
  if (nombre.includes('garbanzo')) return '/assets/d3772.png';
  return '/assets/84c7d.png';
}

export function imagenEstablecimiento(establecimiento: Establecimiento): string {
  if (establecimiento.imagenes?.length) return establecimiento.imagenes[0];
  return establecimiento.tipo === 'restaurante' ? '/assets/6ccb4.png' : '/assets/1b4c4.png';
}
