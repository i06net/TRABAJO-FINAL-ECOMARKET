import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-registro',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule
  ],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  cargando = false;
  mensaje = '';
  error = '';
  form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', Validators.maxLength(100)],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    contrasena: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    rol: ['consumidor' as 'consumidor' | 'comerciante' | 'restaurante', Validators.required]
  });

  registrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando = true;
    this.error = '';
    this.mensaje = '';
    this.auth.registrar(this.form.getRawValue()).subscribe({
      next: () => {
        this.cargando = false;
        this.mensaje = 'Registro realizado. Verifica tu correo antes de iniciar sesion.';
        this.form.reset({ nombre: '', apellidos: '', correo: '', contrasena: '', rol: 'consumidor' });
        window.setTimeout(() => this.router.navigate(['/login']), 800);
      },
      error: error => {
        this.cargando = false;
        this.error = error.error?.mensaje ?? 'No se pudo registrar la cuenta';
      }
    });
  }
}
