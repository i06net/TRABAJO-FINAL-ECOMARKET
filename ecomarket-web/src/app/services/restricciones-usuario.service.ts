import { Injectable, inject, signal } from '@angular/core';
import { Restriccion } from '../models/perfil';
import { AuthService } from './auth.service';
import { PerfilService } from './perfil.service';

/** Restricciones del consumidor autenticado, compartidas por las pantallas que muestran alertas. */
@Injectable({ providedIn: 'root' })
export class RestriccionesUsuarioService {
  private readonly auth = inject(AuthService);
  private readonly perfil = inject(PerfilService);
  private cargadoPara: number | null = null;

  readonly restricciones = signal<Restriccion[]>([]);

  asegurarCargadas(): void {
    const usuario = this.auth.obtenerUsuario();
    if (!usuario || usuario.rol !== 'consumidor' || !this.auth.obtenerToken()) {
      this.restricciones.set([]);
      this.cargadoPara = null;
      return;
    }
    if (this.cargadoPara === usuario.id) return;
    this.cargadoPara = usuario.id;
    this.perfil.restricciones().subscribe({
      next: restricciones => this.restricciones.set(restricciones),
      error: () => (this.cargadoPara = null)
    });
  }

  establecer(restricciones: Restriccion[]): void {
    this.restricciones.set(restricciones);
  }
}
