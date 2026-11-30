import { HttpInterceptorFn } from '@angular/common/http';
import { API_URL } from '../api';

/** Agrega el token JWT a las llamadas a la API cuando hay sesion y la llamada no trae uno propio. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_URL) || request.headers.has('Authorization')) {
    return next(request);
  }
  let token: string | null = null;
  try {
    token = localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
  } catch {
    token = null;
  }
  return next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request);
};
