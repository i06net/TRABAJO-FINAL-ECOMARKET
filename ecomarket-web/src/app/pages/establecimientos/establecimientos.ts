import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Establecimiento } from '../../models/establecimiento';
import { EstablecimientoService } from '../../services/establecimiento.service';

@Component({
  selector: 'app-establecimientos',
  imports: [CommonModule, MatCardModule, MatProgressBarModule, MatTableModule],
  templateUrl: './establecimientos.html',
  styleUrl: './establecimientos.css'
})
export class Establecimientos implements OnInit {
  private readonly servicio = inject(EstablecimientoService);
  establecimientos: Establecimiento[] = [];
  cargando = false;
  error = '';
  columnas = ['nombre', 'tipo', 'distrito', 'estado'];

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.listar().subscribe({
      next: establecimientos => {
        this.establecimientos = establecimientos;
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudieron cargar los establecimientos';
        this.cargando = false;
      }
    });
  }
}
