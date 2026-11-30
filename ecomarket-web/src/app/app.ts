import { Component, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';
import { UsuarioSesion } from './models/auth';
import { Avisos } from './shared/avisos/avisos';
import { TemaService } from './services/tema.service';

interface Shortcut {
  label: string;
  path: string;
}

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    Avisos
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('EcoMarket');
  protected readonly isStandalonePage = signal(true);
  protected readonly usuario = signal<UsuarioSesion | null>(null);

  constructor(private readonly router: Router, private readonly auth: AuthService, _tema: TemaService) {
    const updatePageType = (url: string) => {
      const path = url.split(/[?#]/, 1)[0];
      this.isStandalonePage.set(
        path === '/' ||
          path === '/login' ||
          path === '/registro' ||
          path === '/app' ||
          path === '/buscar' ||
          path === '/productos' ||
          path === '/restaurantes' ||
          path === '/establecimientos' ||
          path === '/mis-guardados' ||
          path === '/mi-cuenta' ||
          path === '/comparar' ||
          path === '/plan-semanal' ||
          path === '/restablecer' ||
          path === '/mapa' ||
          path.startsWith('/restaurantes/') ||
          path.startsWith('/establecimientos/') ||
          path.startsWith('/productos/') ||
          path.startsWith('/negocio/') ||
          path === '/admin' ||
          path.startsWith('/admin/') ||
          path.startsWith('/mockups/')
      );
      this.usuario.set(this.auth.obtenerUsuario());
    };

    updatePageType(router.url);
    router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => updatePageType(event.urlAfterRedirects));
  }

  protected get shortcuts(): Shortcut[] {
    const usuario = this.usuario();
    if (!usuario) return [];
    if (usuario.rol === 'administrador') {
      return [
        { label: 'Inicio', path: '/admin' },
        { label: 'Usuarios', path: '/admin/usuarios' },
        { label: 'Establecimientos', path: '/admin/establecimientos' },
        { label: 'ModeraciÃƒÂ³n', path: '/admin/moderacion' },
        { label: 'EstadÃƒÂ­sticas', path: '/admin/estadisticas' }
      ];
    }
    if (usuario.rol === 'comerciante') {
      return [
        { label: 'Inicio', path: '/negocio/comerciante' },
        { label: 'Mis productos', path: '/negocio/comerciante/productos' },
        { label: 'Mi establecimiento', path: '/negocio/comerciante/perfil' },
        { label: 'EstadÃƒÂ­sticas', path: '/negocio/comerciante/estadisticas' }
      ];
    }
    if (usuario.rol === 'restaurante') {
      return [
        { label: 'Inicio', path: '/negocio/restaurante' },
        { label: 'MenÃƒÂºs y platos', path: '/negocio/restaurante/menus' },
        { label: 'Mi restaurante', path: '/negocio/restaurante/perfil' },
        { label: 'EstadÃƒÂ­sticas', path: '/negocio/restaurante/estadisticas' }
      ];
    }
    return [
      { label: 'Para ti', path: '/app' },
      { label: 'Productos', path: '/productos' },
      { label: 'Restaurantes', path: '/restaurantes' },
      { label: 'Tiendas', path: '/establecimientos' },
      { label: 'Mapa', path: '/mapa' }
    ];
  }

  protected cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.usuario.set(null);
    void this.router.navigate(['/login']);
  }
}
