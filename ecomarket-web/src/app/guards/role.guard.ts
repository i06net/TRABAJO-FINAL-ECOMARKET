import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UsuarioSesion } from '../models/auth';
import { AuthService } from '../services/auth.service';
import { rutaInicialPorRol } from '../utils/role-routing';

export function roleGuard(...rolesPermitidos: UsuarioSesion['rol'][]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const usuario = auth.obtenerUsuario();

    if (!auth.obtenerToken() || !usuario) {
      return router.createUrlTree(['/login'], {
        queryParams: { returnUrl: state.url }
      });
    }

    if (!rolesPermitidos.includes(usuario.rol)) {
      return router.createUrlTree([rutaInicialPorRol(usuario.rol)]);
    }

    return true;
  };
}
