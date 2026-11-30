import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { AvisosService } from '../../../services/avisos.service';
import { mensajeDe } from '../../../shared/resenas/resenas';

/** Pantalla a la que llega el enlace del correo de recuperacion. */
@Component({
  selector: 'app-restablecer',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="restablecer">
      <a class="marca" routerLink="/">EcoMarket</a>
      <section class="tarjeta" aria-labelledby="titulo">
        <h1 id="titulo">Elige una nueva contraseña</h1>
        @if (!token) {
          <p class="error" role="alert">El enlace no es válido. Pide uno nuevo desde “¿Olvidaste tu contraseña?” en la pantalla de inicio de sesión.</p>
          <a class="boton principal" routerLink="/login">Ir a iniciar sesión</a>
        } @else {
          <p class="texto-tenue">El enlace vence 30 minutos después de pedirlo y solo funciona una vez.</p>
          <form (ngSubmit)="guardar()">
            <label class="campo">Nueva contraseña
              <input name="contrasena" type="password" [(ngModel)]="contrasena" minlength="8" maxlength="72" required autocomplete="new-password">
              <small>Mínimo 8 caracteres.</small>
            </label>
            <label class="campo">Repite la contraseña
              <input name="confirmacion" type="password" [(ngModel)]="confirmacion" required autocomplete="new-password">
            </label>
            @if (error) { <p class="error" role="alert">{{ error }}</p> }
            <button class="boton principal" type="submit" [disabled]="guardando">{{ guardando ? 'Guardando…' : 'Guardar contraseña' }}</button>
          </form>
        }
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100vh;background:var(--soft);color:var(--ink)}
    .restablecer{display:grid;justify-items:center;gap:24px;padding:48px 16px}
    .marca{color:var(--ink);font:700 22px var(--font-bold);text-decoration:none}
    .tarjeta{display:grid;gap:14px;width:min(440px,100%);padding:28px;border:1px solid var(--line);border-radius:22px;background:var(--surface);box-shadow:var(--shadow)}
    h1{margin:0;font-size:24px}
    p{margin:0}
    form{display:grid;gap:14px}
    .error{color:var(--danger);font-size:14px}
  `]
})
export class Restablecer implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisosService);

  token = '';
  contrasena = '';
  confirmacion = '';
  guardando = false;
  error = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
  }

  guardar(): void {
    this.error = '';
    if (this.contrasena.length < 8) {
      this.error = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }
    if (this.contrasena !== this.confirmacion) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }
    this.guardando = true;
    this.auth.restablecerContrasena(this.token, this.contrasena).subscribe({
      next: () => {
        this.guardando = false;
        this.avisos.exito('Listo: ya puedes iniciar sesión con tu nueva contraseña.');
        void this.router.navigate(['/login']);
      },
      error: error => {
        this.guardando = false;
        this.error = mensajeDe(error, 'No se pudo restablecer la contraseña.') === 'Token invalido'
          ? 'Este enlace ya se usó o no es válido. Pide uno nuevo desde la pantalla de inicio de sesión.'
          : mensajeDe(error, 'No se pudo restablecer la contraseña.');
      }
    });
  }
}
