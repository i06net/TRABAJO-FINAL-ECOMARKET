import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Publicacion } from '../../models/publicacion';
import { CatalogoService } from '../../services/catalogo.service';

@Component({
  selector: 'app-publicaciones',
  imports: [CommonModule, MatCardModule, MatProgressBarModule, MatTableModule],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css'
})
export class Publicaciones implements OnInit {
  private readonly servicio = inject(CatalogoService);

  publicaciones: Publicacion[] = [];
  cargando = false;
  error = '';
  columnas = ['nombre', 'categoria', 'precio', 'disponible'];

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.listarPublicadas().subscribe({
      next: publicaciones => {
        this.publicaciones = publicaciones;
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudieron cargar las publicaciones';
        this.cargando = false;
      }
    });
  }
}
