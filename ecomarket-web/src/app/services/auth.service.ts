import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, RegistroUsuarioRequest, UsuarioSesion } from '../models/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api/auth';
  private readonly tokenKey = 'ecomarket_token';
  private readonly userKey = 'ecomarket_usuario';

  constructor(private readonly http: HttpClient) {}

  registrar(request: RegistroUsuarioRequest): Observable<UsuarioSesion> {
    return this.http.post<UsuarioSesion>(`${this.apiUrl}/registro`, request);
  }

  iniciarSesion(request: LoginRequest, recordar = true): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request).pipe(
      tap(respuesta => {
        this.cerrarSesion();
        const storage = recordar ? localStorage : sessionStorage;
        storage.setItem(this.tokenKey, respuesta.token);
        storage.setItem(this.userKey, JSON.stringify(respuesta.usuario));
      })
    );
  }

  solicitarRecuperacion(correo: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/recuperacion`, { correo });
  }

  restablecerContrasena(token: string, contrasena: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/restablecer`, { token, contrasena });
  }

  /** Actualiza los datos guardados de la sesion (por ejemplo tras editar el nombre). */
  actualizarUsuario(usuario: UsuarioSesion): void {
    if (!this.esUsuarioSesion(usuario)) return;
    const datos = JSON.stringify(usuario);
    if (localStorage.getItem(this.userKey)) localStorage.setItem(this.userKey, datos);
    if (sessionStorage.getItem(this.userKey)) sessionStorage.setItem(this.userKey, datos);
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.tokenKey) ?? sessionStorage.getItem(this.tokenKey);
  }

  obtenerUsuario(): UsuarioSesion | null {
    const stored =
      localStorage.getItem(this.userKey) ?? sessionStorage.getItem(this.userKey);
    if (!stored) return null;

    try {
      const usuario: unknown = JSON.parse(stored);
      return this.esUsuarioSesion(usuario) ? usuario : null;
    } catch {
      this.cerrarSesion();
      return null;
    }
  }

  private esUsuarioSesion(value: unknown): value is UsuarioSesion {
    if (typeof value !== 'object' || value === null) return false;
    const usuario = value as Record<string, unknown>;
    const rol = usuario['rol'];
    const estado = usuario['estado'];
    return typeof usuario['id'] === 'number' &&
      typeof usuario['nombre'] === 'string' &&
      (typeof usuario['apellidos'] === 'string' || usuario['apellidos'] === null) &&
      typeof usuario['correo'] === 'string' &&
      (rol === 'consumidor' || rol === 'comerciante' || rol === 'restaurante' || rol === 'administrador') &&
      (estado === 'pendiente' || estado === 'activo' || estado === 'suspendido');
  }
}
