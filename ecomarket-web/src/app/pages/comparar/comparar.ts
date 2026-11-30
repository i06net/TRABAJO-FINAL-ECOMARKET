import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Establecimiento } from '../../models/establecimiento';
import { Publicacion } from '../../models/publicacion';
import { CatalogoService } from '../../services/catalogo.service';
import { ComparadorService } from '../../services/comparador.service';
import { EstablecimientoService } from '../../services/establecimiento.service';
import { RestriccionesUsuarioService } from '../../services/restricciones-usuario.service';
import { AlertaAlergenos } from '../../shared/alerta-alergenos/alerta-alergenos';
import { EcoShell } from '../../shared/eco-shell/eco-shell';
import { EstadoCarga } from '../../shared/estado-carga/estado-carga';
import { EstadoError } from '../../shared/estado-error/estado-error';
import { Estrellas } from '../../shared/estrellas/estrellas';
import { mensajeDe } from '../../shared/resenas/resenas';
import { conflictosAlergenos } from '../../utils/alergenos';
import { FILAS_NUTRICION, basesComparables, ganador } from '../../utils/comparar';
import { imagenPublicacion } from '../../utils/imagenes';

/** Comparador de dos productos o platos lado a lado. */
@Component({
  selector: 'app-comparar',
  standalone: true,
  imports: [EcoShell, RouterLink, EstadoCarga, EstadoError, Estrellas, AlertaAlergenos],
  templateUrl: './comparar.html',
  styleUrl: './comparar.css'
})
export class Comparar implements OnInit {
  private readonly catalogo = inject(CatalogoService);
  private readonly establecimientosService = inject(EstablecimientoService);
  protected readonly comparador = inject(ComparadorService);
  private readonly restricciones = inject(RestriccionesUsuarioService);

  protected readonly filas = FILAS_NUTRICION;
  protected readonly imagen = imagenPublicacion;
  protected readonly todas = signal<Publicacion[]>([]);
  protected establecimientos = new Map<number, Establecimiento>();
  protected cargando = true;
  protected error = '';

  protected readonly elegidas = computed(() =>
    this.comparador.seleccion()
      .map(id => this.todas().find(item => item.id === id))
      .filter((item): item is Publicacion => Boolean(item))
  );

  ngOnInit(): void {
    this.restricciones.asegurarCargadas();
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    forkJoin([this.catalogo.listarPublicadas(), this.establecimientosService.listar()]).subscribe({
      next: ([publicaciones, establecimientos]) => {
        this.todas.set(publicaciones);
        this.establecimientos = new Map(establecimientos.map(item => [item.id, item]));
        this.cargando = false;
      },
      error: error => {
        this.cargando = false;
        this.error = mensajeDe(error, 'No se pudo cargar el catálogo.');
      }
    });
  }

  protected valor(publicacion: Publicacion, clave: keyof Publicacion): number | null {
    const valor = publicacion[clave];
    return typeof valor === 'number' ? valor : null;
  }

  protected esGanador(indice: number, clave: keyof Publicacion, mejor: 'menor' | 'mayor' | null): boolean {
    const [a, b] = this.elegidas();
    if (!a || !b || !basesComparables(a, b)) return false;
    return ganador([this.valor(a, clave), this.valor(b, clave)], mejor) === indice;
  }

  protected get comparables(): boolean {
    const [a, b] = this.elegidas();
    return Boolean(a && b && basesComparables(a, b));
  }

  protected get precioGanador(): number | null {
    const [a, b] = this.elegidas();
    if (!a || !b) return null;
    return ganador([a.precio, b.precio], 'menor');
  }

  protected nombreEstablecimiento(id: number): string {
    return this.establecimientos.get(id)?.nombre ?? 'Establecimiento';
  }

  protected conflictos(publicacion: Publicacion) {
    return conflictosAlergenos(publicacion, this.restricciones.restricciones());
  }

  protected base(publicacion: Publicacion): string {
    return { porcion: 'por porción', '100g': 'por 100 g', '100ml': 'por 100 ml' }[publicacion.baseNutricional ?? 'porcion']
      ?? 'sin base declarada';
  }

  protected candidatas(): Publicacion[] {
    return this.todas().filter(item => !this.comparador.contiene(item.id)).slice(0, 8);
  }
}
