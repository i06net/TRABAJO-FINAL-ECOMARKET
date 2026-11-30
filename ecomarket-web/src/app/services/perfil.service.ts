import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../api';
import { Opcion, Perfil, Restriccion } from '../models/perfil';
import { AuthService } from './auth.service';

/** Perfil del usuario autenticado. Guarda en memoria la foto para la cabecera. */
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${API_URL}/perfil`;
  private cargadoPara: number | null = null;

  readonly perfil = signal<Perfil | null>(null);

  /** Carga el perfil una vez por sesion (para la foto de la cabecera). */
  asegurarCargado(): void {
    const usuario = this.auth.obtenerUsuario();
    if (!usuario || !this.auth.obtenerToken()) {
      this.perfil.set(null);
      this.cargadoPara = null;
      return;
    }
    if (this.cargadoPara === usuario.id) return;
    this.cargadoPara = usuario.id;
    this.obtener().subscribe({ error: () => (this.cargadoPara = null) });
  }

  obtener(): Observable<Perfil> {
    return this.http.get<Perfil>(this.url).pipe(tap(perfil => this.publicar(perfil)));
  }

  actualizar(nombre: string, apellidos: string): Observable<Perfil> {
    return this.http.put<Perfil>(this.url, { nombre, apellidos }).pipe(tap(perfil => this.publicar(perfil)));
  }

  cambiarContrasena(actual: string, nueva: string): Observable<void> {
    return this.http.put<void>(`${this.url}/contrasena`, { actual, nueva });
  }

  guardarFoto(foto: string): Observable<Perfil> {
    return this.http.put<Perfil>(`${this.url}/foto`, { foto }).pipe(tap(perfil => this.publicar(perfil)));
  }

  quitarFoto(): Observable<Perfil> {
    return this.http.delete<Perfil>(`${this.url}/foto`).pipe(tap(perfil => this.publicar(perfil)));
  }

  restricciones(): Observable<Restriccion[]> {
    return this.http.get<Restriccion[]>(`${this.url}/restricciones`);
  }

  guardarRestricciones(restricciones: Pick<Restriccion, 'alergenoId' | 'tipo'>[]): Observable<Restriccion[]> {
    return this.http.put<Restriccion[]>(`${this.url}/restricciones`, { restricciones });
  }

  preferencias(): Observable<Opcion[]> {
    return this.http.get<Opcion[]>(`${this.url}/preferencias`);
  }

  guardarPreferencias(etiquetaIds: number[]): Observable<Opcion[]> {
    return this.http.put<Opcion[]>(`${this.url}/preferencias`, { etiquetaIds });
  }

  limpiar(): void {
    this.perfil.set(null);
    this.cargadoPara = null;
  }

  private publicar(perfil: Perfil): void {
    this.perfil.set(perfil);
    this.cargadoPara = perfil.id;
    const { fotoPerfil: _foto, ...usuario } = perfil;
    this.auth.actualizarUsuario(usuario);
  }
}
