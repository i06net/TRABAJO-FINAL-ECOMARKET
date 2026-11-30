import { Component, Input } from '@angular/core';

/** Esqueletos que imitan la forma del contenido mientras llega de la API. */
@Component({
  selector: 'app-estado-carga',
  standalone: true,
  template: `
    <div class="carga" [class.lista]="forma === 'lista'" role="status" [attr.aria-label]="texto">
      @for (item of elementos; track $index) {
        @if (forma === 'tarjetas') {
          <div class="tarjeta"><div class="esqueleto imagen"></div><div class="esqueleto linea corta"></div><div class="esqueleto linea"></div><div class="esqueleto linea media"></div></div>
        } @else {
          <div class="fila"><div class="esqueleto circulo"></div><div class="columna"><div class="esqueleto linea"></div><div class="esqueleto linea media"></div></div></div>
        }
      }
      <span class="visualmente-oculto">{{ texto }}</span>
    </div>
  `,
  styles: [`
    .carga{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:20px;margin:8px 0 20px}
    .carga.lista{grid-template-columns:1fr;gap:12px}
    .tarjeta{display:grid;gap:10px;padding-bottom:14px;border:1px solid var(--line);border-radius:20px;overflow:hidden;background:var(--surface)}
    .tarjeta .linea{margin:0 16px}
    .imagen{height:140px;border-radius:0}
    .linea{height:12px}
    .linea.corta{width:40%}
    .linea.media{width:65%}
    .fila{display:flex;gap:14px;align-items:center;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
    .circulo{width:40px;height:40px;border-radius:50%;flex:none}
    .columna{display:grid;gap:8px;flex:1}
  `]
})
export class EstadoCarga {
  @Input() cantidad = 4;
  @Input() forma: 'tarjetas' | 'lista' = 'tarjetas';
  @Input() texto = 'Cargando…';

  get elementos(): number[] {
    return Array.from({ length: this.cantidad }, (_, indice) => indice);
  }
}
