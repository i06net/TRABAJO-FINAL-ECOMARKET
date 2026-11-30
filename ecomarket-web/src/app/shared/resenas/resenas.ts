import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Resena } from '../../models/resena';
import { AuthService } from '../../services/auth.service';
import { AvisosService } from '../../services/avisos.service';
import { ResenasService } from '../../services/resenas.service';
import { EstadoCarga } from '../estado-carga/estado-carga';
import { EstadoError } from '../estado-error/estado-error';
import { Estrellas } from '../estrellas/estrellas';

/** Lista y formulario de reseñas para un establecimiento o una publicación. */
@Component({
  selector: 'app-resenas',
  standalone: true,
  imports: [FormsModule, DatePipe, RouterLink, Estrellas, EstadoCarga, EstadoError],
  templateUrl: './resenas.html',
  styleUrl: './resenas.css'
})
export class Resenas implements OnChanges {
  private readonly servicio = inject(ResenasService);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisosService);

  @Input() establecimientoId: number | null = null;
  @Input() publicacionId: number | null = null;
  @Input() titulo = 'Reseñas';
  /** Avisa al padre para que refresque el promedio mostrado. */
  @Output() readonly cambio = new EventEmitter<{ promedio: number | null; total: number }>();

  resenas: Resena[] = [];
  cargando = false;
  error = '';
  calificacion = 0;
  comentario = '';
  guardando = false;
  errorFormulario = '';

  get puedeResenar(): boolean {
    return Boolean(this.auth.obtenerToken() && this.auth.obtenerUsuario()?.rol === 'consumidor');
  }

  get sinSesion(): boolean {
    return !this.auth.obtenerToken();
  }

  get propia(): Resena | undefined {
    return this.resenas.find(resena => resena.propia);
  }

  get promedio(): number | null {
    if (!this.resenas.length) return null;
    return this.resenas.reduce((suma, resena) => suma + resena.calificacion, 0) / this.resenas.length;
  }

  get distribucion(): { estrellas: number; cantidad: number; porcentaje: number }[] {
    return [5, 4, 3, 2, 1].map(estrellas => {
      const cantidad = this.resenas.filter(resena => resena.calificacion === estrellas).length;
      return { estrellas, cantidad, porcentaje: this.resenas.length ? (cantidad / this.resenas.length) * 100 : 0 };
    });
  }

  ngOnChanges(): void {
    this.cargar();
  }

  cargar(): void {
    if (!this.establecimientoId && !this.publicacionId) return;
    this.cargando = true;
    this.error = '';
    this.servicio.listar({
      establecimientoId: this.establecimientoId ?? undefined,
      publicacionId: this.publicacionId ?? undefined
    }).subscribe({
      next: resenas => {
        this.resenas = resenas;
        this.cargando = false;
        const propia = this.propia;
        if (propia) {
          this.calificacion = propia.calificacion;
          this.comentario = propia.comentario ?? '';
        }
      },
      error: error => {
        this.cargando = false;
        this.error = mensajeDe(error, 'No se pudieron cargar las reseñas.');
      }
    });
  }

  guardar(): void {
    this.errorFormulario = '';
    if (this.calificacion < 1) {
      this.errorFormulario = 'Elige de 1 a 5 estrellas.';
      return;
    }
    this.guardando = true;
    this.servicio.guardar({
      establecimientoId: this.establecimientoId,
      publicacionId: this.publicacionId,
      calificacion: this.calificacion,
      comentario: this.comentario.trim()
    }).subscribe({
      next: resena => {
        const editada = Boolean(this.propia);
        this.resenas = [resena, ...this.resenas.filter(item => item.id !== resena.id)];
        this.guardando = false;
        this.avisos.exito(editada ? 'Actualizamos tu reseña.' : 'Gracias, tu reseña ya está publicada.');
        this.emitir();
      },
      error: error => {
        this.guardando = false;
        this.errorFormulario = mensajeDe(error, 'No se pudo publicar la reseña.');
      }
    });
  }

  eliminar(resena: Resena): void {
    this.servicio.eliminar(resena.id).subscribe({
      next: () => {
        this.resenas = this.resenas.filter(item => item.id !== resena.id);
        this.calificacion = 0;
        this.comentario = '';
        this.avisos.exito('Eliminamos tu reseña.');
        this.emitir();
      },
      error: error => this.avisos.error(mensajeDe(error, 'No se pudo eliminar la reseña.'))
    });
  }

  private emitir(): void {
    this.cambio.emit({ promedio: this.promedio, total: this.resenas.length });
  }
}

export function mensajeDe(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'No hay conexión con la API de EcoMarket.';
    const cuerpo = error.error as Record<string, unknown> | string | null;
    if (typeof cuerpo === 'string' && cuerpo.trim()) return cuerpo;
    if (cuerpo && typeof cuerpo === 'object') {
      if (typeof cuerpo['mensaje'] === 'string') return cuerpo['mensaje'];
      const primero = Object.values(cuerpo).find(valor => typeof valor === 'string');
      if (typeof primero === 'string') return primero;
    }
  }
  return fallback;
}
