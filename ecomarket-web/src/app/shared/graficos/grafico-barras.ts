import { Component, Input } from '@angular/core';

export interface Barra {
  nombre: string;
  valor: number;
}

/** Ranking con barras horizontales de una sola serie; tooltip con el porcentaje al pasar o enfocar. */
@Component({
  selector: 'app-grafico-barras',
  standalone: true,
  template: `
    <figure class="grafico">
      <figcaption><span>{{ titulo }}</span></figcaption>
      @if (barras.length) {
        <ol class="barras">
          @for (barra of barras; track barra.nombre) {
            <li tabindex="0" [attr.aria-label]="barra.nombre + ': ' + barra.valor + ' ' + unidad + ', ' + porcentaje(barra) + '% del total'">
              <span class="barra-nombre">{{ barra.nombre }}</span>
              <span class="barra-pista">
                <span class="barra-relleno" [style.width.%]="ancho(barra)"></span>
                <span class="barra-tooltip" aria-hidden="true">{{ barra.valor }} {{ unidad }} · {{ porcentaje(barra) }}% del total</span>
              </span>
              <span class="barra-valor">{{ barra.valor }}</span>
            </li>
          }
        </ol>
      } @else {
        <p class="sin-datos">{{ vacio }}</p>
      }
    </figure>
  `,
  styleUrl: './graficos.css'
})
export class GraficoBarras {
  @Input() barras: Barra[] = [];
  @Input() titulo = '';
  @Input() unidad = 'visitas';
  @Input() vacio = 'Todavía no hay datos en este periodo.';

  private get maximo(): number {
    return Math.max(1, ...this.barras.map(barra => barra.valor));
  }

  private get total(): number {
    return this.barras.reduce((suma, barra) => suma + barra.valor, 0) || 1;
  }

  protected ancho(barra: Barra): number {
    return Math.max(2, (barra.valor / this.maximo) * 100);
  }

  protected porcentaje(barra: Barra): number {
    return Math.round((barra.valor / this.total) * 100);
  }
}
