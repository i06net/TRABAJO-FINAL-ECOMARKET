import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Recomendacion } from '../../models/ia';
import { IaService } from '../../services/ia.service';

@Component({
  selector: 'app-recomendaciones',
  imports: [CommonModule, MatCardModule, MatButtonModule, MatProgressBarModule],
  templateUrl: './recomendaciones.html',
  styleUrl: './recomendaciones.css'
})
export class Recomendaciones implements OnInit {
  private readonly service = inject(IaService);
  recomendaciones: Recomendacion[] = [];
  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.service.recomendar().subscribe({
      next: recomendaciones => {
        this.recomendaciones = recomendaciones;
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudieron generar las recomendaciones';
        this.cargando = false;
      }
    });
  }

  valorar(recomendacion: Recomendacion, valoracion: 'util' | 'no_util'): void {
    this.service.valorar(recomendacion.id, valoracion).subscribe({
      next: actualizada => {
        recomendacion.valoracion = actualizada.valoracion;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudo registrar la valoracion';
      }
    });
  }
}
