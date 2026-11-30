import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { RegistroUsuarioRequest, UsuarioSesion } from '../../../models/auth';
import { combineLatest } from 'rxjs';
import { mensajeRolNoPermitido, rolPermitido, rutaInicialPorRol } from '../../../utils/role-routing';

@Component({
  selector: 'app-auth-design',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css'
})
export class AuthDesign implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  business = false;
  register = false;
  show = false;
  showConfirmation = false;
  accepted = false;
  remember = true;
  loading = false;
  error = '';
  message = '';
  correo = '';
  contrasena = '';
  confirmarContrasena = '';
  nombre = '';
  apellidos = '';
  nombreResponsable = '';
  nombreNegocio = '';
  telefono = '';
  tipoNegocio: 'comerciante' | 'restaurante' = 'comerciante';

  constructor(private readonly route: ActivatedRoute) {}

  ngOnInit(): void {
    combineLatest([this.route.data, this.route.queryParamMap])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([data, params]) => {
        const business = params.get('business');
        const register = params.get('register');
        this.business =
          business === null ? data['business'] === true : business === 'true';
        this.register =
          register === null ? data['register'] === true : register === 'true';
      });
  }

  rutaAutenticacion(business: boolean, register: boolean): string {
    if (register) return business ? '/negocio/registro' : '/registro';
    return business ? '/negocio/login' : '/login';
  }

  get brandRoute(): string {
    const usuario = this.auth.obtenerUsuario();
    return this.auth.obtenerToken() && usuario ? rutaInicialPorRol(usuario.rol) : '/';
  }

  submit(): void {
    this.error = '';
    this.message = '';
    if (!this.register) {
      this.iniciarSesion();
      return;
    }

    const nombreCuenta = this.business ? this.nombreResponsable.trim() : this.nombre.trim();
    const partesNombre = nombreCuenta.split(/\s+/);
    const nombre = partesNombre.shift() ?? '';
    const apellidos = this.business
      ? partesNombre.join(' ')
      : this.apellidos.trim();

    if (!nombre || !apellidos || !this.correo.trim() || !this.contrasena) {
      this.error = 'Completa todos los campos obligatorios.';
      return;
    }
    if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(this.contrasena)) {
      this.error = 'La contraseña debe tener 8 caracteres, una mayúscula y un número.';
      return;
    }
    if (this.contrasena !== this.confirmarContrasena) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }
    if (!this.accepted) {
      this.error = 'Acepta los términos y la política de privacidad para continuar.';
      return;
    }
    if (this.business && (!this.nombreNegocio.trim() || !this.telefono.trim())) {
      this.error = 'Indica el nombre del negocio y un teléfono de contacto.';
      return;
    }

    const request: RegistroUsuarioRequest = {
      nombre,
      apellidos,
      correo: this.correo.trim(),
      contrasena: this.contrasena,
      rol: this.business ? this.tipoNegocio : 'consumidor'
    };

    this.loading = true;
    this.auth.registrar(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: usuario => {
        if (usuario.rol !== request.rol) {
          this.loading = false;
          this.error = 'El rol devuelto por el servidor no coincide con el seleccionado. No se inició sesión.';
          return;
        }
        this.iniciarSesionTrasRegistro(usuario.rol);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = this.mensajeError(error, 'No se pudo crear la cuenta. Inténtalo de nuevo.');
      }
    });
  }

  recuperar(): void {
    this.error = '';
    this.message = '';
    if (!this.correo.trim()) {
      this.error = 'Escribe tu correo electrónico para recuperar la contraseña.';
      return;
    }
    this.loading = true;
    this.auth.solicitarRecuperacion(this.correo.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: respuesta => {
          this.loading = false;
          this.message = respuesta.mensaje;
        },
        error: (error: unknown) => {
          this.loading = false;
          this.error = this.mensajeError(error, 'No se pudo solicitar la recuperación.');
        }
      });
  }

  private iniciarSesion(): void {
    if (!this.correo.trim() || !this.contrasena) {
      this.error = 'Escribe tu correo electrónico y contraseña.';
      return;
    }
    this.loading = true;
    this.auth.iniciarSesion(
      { correo: this.correo.trim(), contrasena: this.contrasena },
      this.remember
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        this.loading = false;
        if (!rolPermitido(respuesta.usuario.rol, this.business)) {
          this.auth.cerrarSesion();
          this.error = mensajeRolNoPermitido(this.business);
          return;
        }
        this.navegarPorRol(respuesta.usuario);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = this.mensajeError(error, 'No se pudo iniciar sesión. Revisa tus datos.');
      }
    });
  }

  private iniciarSesionTrasRegistro(rolEsperado: RegistroUsuarioRequest['rol']): void {
    this.auth.iniciarSesion(
      { correo: this.correo.trim(), contrasena: this.contrasena },
      this.remember
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        this.loading = false;
        if (respuesta.usuario.rol !== rolEsperado) {
          this.auth.cerrarSesion();
          this.error = 'El rol de la cuenta cambió durante el inicio de sesión. Revisa con soporte antes de continuar.';
          return;
        }
        this.navegarPorRol(respuesta.usuario);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = `La cuenta se creó, pero no se pudo iniciar sesión. ${this.mensajeError(error, 'Inicia sesión con tus datos.')}`;
      }
    });
  }

  private navegarPorRol(usuario: UsuarioSesion): void {
    const ruta = this.register && this.business &&
      (usuario.rol === 'comerciante' || usuario.rol === 'restaurante')
      ? `${rutaInicialPorRol(usuario.rol)}/perfil`
      : rutaInicialPorRol(usuario.rol);
    const state = this.register && this.business
      ? { state: { negocioNuevo: { nombre: this.nombreNegocio.trim(), telefono: this.telefono.trim() } } }
      : undefined;
    void this.router.navigate([ruta], state);
  }

  private mensajeError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string' && error.error.trim()) return error.error;
      if (error.error && typeof error.error === 'object') {
        const body = error.error as Record<string, unknown>;
        if (typeof body['mensaje'] === 'string') return body['mensaje'];
        if (typeof body['message'] === 'string') return body['message'];
      }
    }
    return fallback;
  }
}
