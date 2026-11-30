import { UsuarioSesion } from '../models/auth';

export function rolPermitido(rol: UsuarioSesion['rol'], esNegocio: boolean): boolean {
  if (rol === 'administrador') return true;
  return esNegocio ? rol === 'comerciante' || rol === 'restaurante' : rol === 'consumidor';
}

export function mensajeRolNoPermitido(esNegocio: boolean): string {
  return esNegocio
    ? 'Esta cuenta no es de negocio. Inicia sesión en la pestaña Consumidor.'
    : 'Esta cuenta es de negocio. Inicia sesión en la pestaña Negocio.';
}

export function rutaInicialPorRol(rol: UsuarioSesion['rol']): string {
  if (rol === 'administrador') return '/admin';
  if (rol === 'comerciante') return '/negocio/comerciante';
  if (rol === 'restaurante') return '/negocio/restaurante';
  return '/app';
}
