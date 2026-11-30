import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../services/auth.service';
import { UsuarioSesion } from '../../../models/auth';
import { mensajeRolNoPermitido, rolPermitido, rutaInicialPorRol } from '../../../utils/role-routing';

@Component({
  selector: 'app-login',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  cargando = false;
  recuperando = false;
  mostrarContrasena = false;
  recordarSesion = true;
  tipoCuenta: 'consumidor' | 'negocio' = 'consumidor';
  mensaje = '';
  error = '';
  form = this.formBuilder.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', Validators.required]
  });

  iniciarSesion(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando = true;
    this.error = '';
    this.mensaje = '';
    this.auth.iniciarSesion(this.form.getRawValue(), this.recordarSesion).subscribe({
      next: respuesta => {
        this.cargando = false;
        const esNegocio = this.tipoCuenta === 'negocio';
        if (!rolPermitido(respuesta.usuario.rol, esNegocio)) {
          this.auth.cerrarSesion();
          this.error = mensajeRolNoPermitido(esNegocio);
          return;
        }
        this.mensaje = 'Sesion iniciada correctamente';
        this.irAlPanel(respuesta.usuario);
      },
      error: error => {
        this.cargando = false;
        this.error = error.error?.mensaje ?? 'No se pudo iniciar sesion';
      }
    });
  }

  seleccionarTipo(tipo: 'consumidor' | 'negocio'): void {
    this.tipoCuenta = tipo;
    this.error = '';
  }

  get brandRoute(): string {
    const usuario = this.auth.obtenerUsuario();
    return this.auth.obtenerToken() && usuario ? rutaInicialPorRol(usuario.rol) : '/';
  }

  cambiarRecordar(event: Event): void {
    this.recordarSesion = (event.target as HTMLInputElement).checked;
  }

  cambiarVisibilidadContrasena(): void {
    this.mostrarContrasena = !this.mostrarContrasena;
  }

  recuperarContrasena(): void {
    const correo = this.form.controls.correo;
    correo.markAsTouched();
    if (correo.invalid) {
      this.error = 'Escribe un correo valido para solicitar la recuperacion.';
      return;
    }

    this.recuperando = true;
    this.error = '';
    this.mensaje = '';
    this.auth.solicitarRecuperacion(correo.value).subscribe({
      next: respuesta => {
        this.recuperando = false;
        this.mensaje = respuesta.mensaje;
      },
      error: error => {
        this.recuperando = false;
        this.error = error.error?.mensaje ?? 'No se pudo enviar la solicitud';
      }
    });
  }

  volverInicio(): void {
    void this.router.navigate(['/']);
  }

  private irAlPanel(usuario: UsuarioSesion): void {
    void this.router.navigate([rutaInicialPorRol(usuario.rol)]);
  }
}
