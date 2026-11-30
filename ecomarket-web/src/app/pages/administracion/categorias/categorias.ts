import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { Categoria } from '../../../models/categoria';
import { CategoriaService } from '../../../services/categoria.service';

@Component({
  selector: 'app-categorias',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatIconModule
  ],
  templateUrl: './categorias.html',
  styleUrl: './categorias.css'
})
export class Categorias implements OnInit {
  categorias: Categoria[] = [];
  cargando = false;
  error = '';
  ambitos = ['establecimiento', 'producto', 'plato'];
  columnas = ['nombre', 'ambito', 'acciones'];

  private readonly categoriaService = inject(CategoriaService);
  private readonly formBuilder = inject(FormBuilder);

  form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    ambito: ['establecimiento' as 'establecimiento' | 'producto' | 'plato', Validators.required]
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.categoriaService.listar().subscribe({
      next: categorias => {
        this.categorias = categorias;
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudieron cargar las categorias';
        this.cargando = false;
      }
    });
  }

  registrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.categoriaService.registrar(this.form.getRawValue()).subscribe({
      next: () => {
        this.form.reset({
          nombre: '',
          ambito: 'establecimiento'
        });
        this.cargar();
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudo registrar la categoria';
      }
    });
  }

  eliminar(categoria: Categoria): void {
    if (!confirm(`¿Eliminar la categoria "${categoria.nombre}"?`)) {
      return;
    }

    this.categoriaService.eliminar(categoria.id).subscribe({
      next: () => this.cargar(),
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudo eliminar la categoria';
      }
    });
  }
}
