import { Component, Input, OnChanges, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PanelEstadisticas } from '../../models/estadisticas';
import { EstadisticasService } from '../../services/estadisticas.service';
import { EstadoCarga } from '../estado-carga/estado-carga';
import { EstadoError } from '../estado-error/estado-error';
import { Barra, GraficoBarras } from '../graficos/grafico-barras';
import { GraficoLinea } from '../graficos/grafico-linea';
import { mensajeDe } from '../resenas/resenas';

const ORIGENES: Record<string, string> = {
  busqueda: 'Búsqueda', mapa: 'Mapa', recomendado: 'Recomendados', directo: 'Enlace directo', sin_origen: 'Sin origen'
};
const ROLES: Record<string, string> = {
  consumidor: 'Consumidores', comerciante: 'Comerciantes', restaurante: 'Restaurantes', administrador: 'Administradores'
};

/** Panel de estadisticas con graficos para un negocio o para toda la plataforma. */
@Component({
  selector: 'app-panel-estadisticas',
  standalone: true,
  imports: [GraficoLinea, GraficoBarras, EstadoCarga, EstadoError, RouterLink],
  templateUrl: './panel-estadisticas.html',
  styleUrl: './panel-estadisticas.css'
})
export class PanelEstadisticasComponente implements OnChanges {
  private readonly servicio = inject(EstadisticasService);

  @Input() modo: 'negocio' | 'plataforma' = 'negocio';
  @Input() establecimientoId: number | null = null;
  @Input() item = 'publicaciones';
  /** Publicaciones visibles del negocio, para la primera tarjeta. */
  @Input() publicados: number | null = null;
  /** Ruta para gestionar el catálogo desde la tarjeta de sugerencia. */
  @Input() rutaGestion: string | null = null;
  @Input() nombreLugar = 'tu establecimiento';

  readonly periodos = [7, 30, 90];
  dias = 30;
  datos: PanelEstadisticas | null = null;
  cargando = false;
  error = '';

  ngOnChanges(): void {
    this.cargar();
  }

  cambiarPeriodo(dias: number): void {
    if (dias === this.dias) return;
    this.dias = dias;
    this.cargar();
  }

  cargar(): void {
    if (this.modo === 'negocio' && !this.establecimientoId) return;
    this.cargando = true;
    this.error = '';
    const consulta = this.modo === 'negocio'
      ? this.servicio.negocio(this.establecimientoId as number, this.dias)
      : this.servicio.plataforma(this.dias);
    consulta.subscribe({
      next: datos => {
        this.datos = datos;
        this.cargando = false;
      },
      error: error => {
        this.cargando = false;
        this.error = mensajeDe(error, 'No se pudieron cargar las estadísticas.');
      }
    });
  }

  /** Origen de las visitas en porcentaje, de mayor a menor. */
  get canales(): { nombre: string; valor: number; porcentaje: number }[] {
    const total = this.origenes.reduce((suma, item) => suma + item.valor, 0) || 1;
    return this.origenes.map(item => ({ ...item, porcentaje: Math.round((item.valor / total) * 100) }));
  }

  /** Publicaciones más vistas con su parte del total. */
  get ranking(): { id: number; nombre: string; visitas: number; porcentaje: number }[] {
    const lista = this.datos?.publicacionesMasVistas ?? [];
    const total = lista.reduce((suma, item) => suma + item.visitas, 0) || 1;
    return lista.map(item => ({ ...item, porcentaje: Math.round((item.visitas / total) * 100) }));
  }

  get titulo(): string {
    return this.modo === 'negocio' ? `Visitas a ${this.nombreLugar}` : 'Visitas en EcoMarket';
  }

  get resumenPeriodo(): string {
    return `${this.datos?.totalVisitas ?? 0} visitas durante los últimos ${this.dias} días`;
  }

  get favorito(): string | null {
    return this.ranking[0]?.nombre ?? null;
  }

  get promedioDiario(): string {
    if (!this.datos?.visitasPorDia.length) return '0';
    return (this.datos.totalVisitas / this.datos.visitasPorDia.length).toFixed(1);
  }

  get diaPico(): string {
    const serie = this.datos?.visitasPorDia ?? [];
    const pico = serie.reduce((mejor, dato) => (dato.visitas > (mejor?.visitas ?? -1) ? dato : mejor), serie[0]);
    if (!pico || pico.visitas === 0) return 'Sin visitas';
    const [anio, mes, dia] = pico.fecha.split('-').map(Number);
    return `${new Date(anio, mes - 1, dia).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })} · ${pico.visitas}`;
  }

  get masVistos(): Barra[] {
    return (this.datos?.publicacionesMasVistas ?? []).map(item => ({ nombre: item.nombre, valor: item.visitas }));
  }

  get establecimientos(): Barra[] {
    return (this.datos?.establecimientosMasVistos ?? []).map(item => ({ nombre: item.nombre, valor: item.visitas }));
  }

  get origenes(): Barra[] {
    return Object.entries(this.datos?.visitasPorOrigen ?? {})
      .map(([clave, valor]) => ({ nombre: ORIGENES[clave] ?? clave, valor }))
      .sort((a, b) => b.valor - a.valor);
  }

  get usuarios(): { nombre: string; valor: number }[] {
    return Object.entries(this.datos?.usuariosPorRol ?? {})
      .map(([clave, valor]) => ({ nombre: ROLES[clave] ?? clave, valor }));
  }

  get totalUsuarios(): number {
    return this.usuarios.reduce((suma, item) => suma + item.valor, 0);
  }
}
