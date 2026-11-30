import { Component, Input, OnChanges } from '@angular/core';
import { SerieDia } from '../../models/estadisticas';

interface Punto { x: number; y: number; dato: SerieDia; }
interface Columna { x: number; y: number; ancho: number; alto: number; pico: boolean; dato: SerieDia; }

const ANCHO = 640;
const ALTO = 220;
const MARGEN = { arriba: 16, derecha: 16, abajo: 28, izquierda: 36 };

/** Visitas por dia: area + linea de una sola serie, con cruz y tooltip al pasar o con flechas. */
@Component({
  selector: 'app-grafico-linea',
  standalone: true,
  templateUrl: './grafico-linea.html',
  styleUrl: './graficos.css'
})
export class GraficoLinea implements OnChanges {
  @Input({ required: true }) serie: SerieDia[] = [];
  @Input() titulo = 'Visitas por día';
  @Input() subtitulo = '';
  /** 'barras' dibuja columnas verticales y resalta el día con más visitas. */
  @Input() tipo: 'linea' | 'barras' = 'linea';
  @Input() unidad = 'visitas';

  protected readonly ancho = ANCHO;
  protected readonly alto = ALTO;
  protected readonly margen = MARGEN;
  protected puntos: Punto[] = [];
  protected linea = '';
  protected area = '';
  protected marcas: { y: number; valor: number }[] = [];
  protected etiquetasX: Punto[] = [];
  protected columnas: Columna[] = [];
  protected activo: number | null = null;
  protected verTabla = false;

  ngOnChanges(): void {
    const maximo = Math.max(1, ...this.serie.map(item => item.visitas));
    const techo = escalaBonita(maximo);
    const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha;
    const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
    const paso = this.serie.length > 1 ? anchoUtil / (this.serie.length - 1) : 0;
    this.puntos = this.serie.map((dato, indice) => ({
      x: MARGEN.izquierda + paso * indice,
      y: MARGEN.arriba + altoUtil - (dato.visitas / techo) * altoUtil,
      dato
    }));
    this.linea = this.puntos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const base = MARGEN.arriba + altoUtil;
    this.area = this.puntos.length
      ? `${this.linea} L${this.puntos[this.puntos.length - 1].x.toFixed(1)},${base} L${this.puntos[0].x.toFixed(1)},${base} Z`
      : '';
    this.marcas = [0, 0.5, 1].map(f => ({ y: MARGEN.arriba + altoUtil - f * altoUtil, valor: Math.round(techo * f) }));
    const n = this.puntos.length;
    this.etiquetasX = n ? [this.puntos[0], this.puntos[Math.floor((n - 1) / 2)], this.puntos[n - 1]] : [];
    // Columnas: cada dia ocupa una franja; la columna usa el 55 % para dejar aire entre barras.
    const franja = n ? anchoUtil / n : 0;
    const pico = Math.max(0, ...this.serie.map(item => item.visitas));
    // Solo se resalta un dia: el mas reciente con el maximo de visitas.
    const indicePico = pico > 0 ? this.serie.map(item => item.visitas).lastIndexOf(pico) : -1;
    this.columnas = this.serie.map((dato, indice) => {
      const alto = (dato.visitas / techo) * altoUtil;
      return {
        x: MARGEN.izquierda + franja * indice + franja * 0.225,
        y: base - alto,
        ancho: Math.max(2, franja * 0.55),
        alto,
        pico: indice === indicePico,
        dato
      };
    });
    if (this.tipo === 'barras') {
      this.puntos = this.columnas.map(columna => ({ x: columna.x + columna.ancho / 2, y: columna.y, dato: columna.dato }));
      this.etiquetasX = n <= 10 ? this.puntos : this.etiquetasX.map(etiqueta => this.puntos[this.serie.indexOf(etiqueta.dato)]);
    }
    this.activo = null;
  }

  protected get total(): number {
    return this.serie.reduce((suma, item) => suma + item.visitas, 0);
  }

  protected get puntoActivo(): Punto | null {
    return this.activo === null ? null : this.puntos[this.activo] ?? null;
  }

  protected mover(evento: MouseEvent, svg: Element): void {
    const caja = svg.getBoundingClientRect();
    const x = ((evento.clientX - caja.left) / caja.width) * ANCHO;
    let mejor = 0;
    this.puntos.forEach((punto, indice) => {
      if (Math.abs(punto.x - x) < Math.abs(this.puntos[mejor].x - x)) mejor = indice;
    });
    this.activo = this.puntos.length ? mejor : null;
  }

  protected teclado(evento: KeyboardEvent): void {
    if (!this.puntos.length) return;
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowLeft') {
      evento.preventDefault();
      const actual = this.activo ?? (evento.key === 'ArrowRight' ? -1 : this.puntos.length);
      const delta = evento.key === 'ArrowRight' ? 1 : -1;
      this.activo = Math.max(0, Math.min(this.puntos.length - 1, actual + delta));
    }
    if (evento.key === 'Escape') this.activo = null;
  }

  protected tooltipIzquierda(punto: Punto): string {
    return `${(punto.x / ANCHO) * 100}%`;
  }

  protected fechaCorta(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    const opciones: Intl.DateTimeFormatOptions = this.tipo === 'barras' && this.serie.length <= 10
      ? { weekday: 'short', day: 'numeric' }
      : { day: 'numeric', month: 'short' };
    return new Date(anio, mes - 1, dia).toLocaleDateString('es-PE', opciones);
  }

  protected fechaLarga(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    return new Date(anio, mes - 1, dia).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
  }
}

/** Redondea el maximo a 1, 2 o 5 x 10^n para que el eje tenga numeros limpios. */
export function escalaBonita(maximo: number): number {
  const potencia = 10 ** Math.floor(Math.log10(Math.max(1, maximo)));
  for (const factor of [1, 2, 5, 10]) {
    if (factor * potencia >= maximo) return factor * potencia;
  }
  return 10 * potencia;
}
