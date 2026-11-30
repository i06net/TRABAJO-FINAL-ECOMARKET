import { Component, Input, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PerfilService } from '../../services/perfil.service';
import { RestriccionesUsuarioService } from '../../services/restricciones-usuario.service';
import { TemaService } from '../../services/tema.service';
import { rutaInicialPorRol } from '../../utils/role-routing';

@Component({
  selector: 'app-eco-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './eco-shell.html',
  styleUrl: './eco-shell.css'
})
export class EcoShell implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly perfil = inject(PerfilService);
  private readonly restricciones = inject(RestriccionesUsuarioService);
  protected readonly tema = inject(TemaService);

  @Input() area: 'consumer' | 'business' | 'admin' = 'consumer';
  @Input() role = '';

  ngOnInit(): void {
    // La foto vive en la base de datos: se pide una vez por sesion.
    this.perfil.asegurarCargado();
    this.restricciones.asegurarCargadas();
  }

  get conSesion(): boolean {
    return Boolean(this.auth.obtenerToken() && this.auth.obtenerUsuario());
  }

  get esConsumidor(): boolean {
    return this.conSesion && this.auth.obtenerUsuario()?.rol === 'consumidor';
  }

  get brandRoute(): string {
    const usuario = this.auth.obtenerUsuario();
    return this.auth.obtenerToken() && usuario ? rutaInicialPorRol(usuario.rol) : '/';
  }

  get foto(): string | null {
    return this.conSesion ? this.perfil.perfil()?.fotoPerfil ?? null : null;
  }

  get badge(): string { return this.area === 'consumer' ? 'PARA TI' : this.area === 'business' ? 'PARA NEGOCIOS' : 'ADMINISTRACIÓN'; }

  get homeRoute(): string {
    if (this.area === 'admin') return '/admin';
    if (this.area === 'business') {
      return this.role === 'restaurant' ? '/negocio/restaurante' : '/negocio/comerciante';
    }
    return '/app';
  }

  get textoTema(): string {
    return this.tema.tema() === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro';
  }

  salir(): void {
    this.auth.cerrarSesion();
    this.perfil.limpiar();
    this.restricciones.establecer([]);
    void this.router.navigate(['/login']);
  }

  get nav() {
    if (this.area === 'consumer') {
      const base = [['Para ti','/app'],['Productos','/productos'],['Restaurantes','/restaurantes'],['Tiendas','/establecimientos'],['Mapa','/mapa'],['Comparar','/comparar']];
      return this.esConsumidor ? [...base, ['Plan semanal','/plan-semanal']] : base;
    }
    if (this.area === 'admin') return [['Inicio','/admin'],['Usuarios','/admin/usuarios'],['Establecimientos','/admin/establecimientos'],['Moderación','/admin/moderacion'],['Estadísticas','/admin/estadisticas']];
    const base = this.role === 'restaurant' ? '/negocio/restaurante' : '/negocio/comerciante';
    return this.role === 'restaurant'
      ? [['Inicio',base],['Menús y platos',base+'/menus'],['Mi restaurante',base+'/perfil'],['Estadísticas',base+'/estadisticas']]
      : [['Inicio',base],['Mis productos',base+'/productos'],['Mi establecimiento',base+'/perfil'],['Estadísticas',base+'/estadisticas']];
  }
}
