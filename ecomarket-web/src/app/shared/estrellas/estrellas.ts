import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Calificacion con estrellas. Solo lectura por defecto; con editable=true funciona como radio. */
@Component({
  selector: 'app-estrellas',
  standalone: true,
  template: `
    @if (editable) {
      <div class="estrellas editable" role="radiogroup" [attr.aria-label]="etiqueta">
        @for (n of cinco; track n) {
          <button type="button" role="radio" [attr.aria-checked]="valor === n" [attr.aria-label]="n + (n === 1 ? ' estrella' : ' estrellas')"
            [class.llena]="n <= (sobre || valor || 0)" (mouseenter)="sobre = n" (mouseleave)="sobre = 0" (click)="elegir(n)">★</button>
        }
      </div>
    } @else {
      <span class="estrellas" [attr.aria-label]="textoLectura">
        @for (n of cinco; track n) {
          <span aria-hidden="true" class="estrella" [style.--relleno]="relleno(n)">★</span>
        }
        @if (mostrarNumero) {
          <span class="numero">{{ valor === null || valor === undefined ? 'Sin reseñas' : valor.toFixed(1) }}@if (total !== null) { <small> ({{ total }})</small> }</span>
        }
      </span>
    }
  `,
  styles: [`
    :host{display:inline-flex}
    .estrellas{display:inline-flex;align-items:center;gap:1px;font-size:inherit;line-height:1}
    .estrella{position:relative;color:var(--line)}
    .estrella::before{content:"★";position:absolute;inset:0;width:var(--relleno);overflow:hidden;color:var(--star)}
    .numero{margin-left:6px;color:var(--ink);font-size:.9em;font-weight:700}
    .numero small{color:var(--muted);font-weight:400}
    .editable button{padding:2px;border:0;background:transparent;color:var(--line);font-size:28px;line-height:1;cursor:pointer}
    .editable button.llena{color:var(--star)}
  `]
})
export class Estrellas {
  @Input() valor: number | null | undefined = null;
  @Input() total: number | null = null;
  @Input() editable = false;
  @Input() mostrarNumero = true;
  @Input() etiqueta = 'Calificación';
  @Output() readonly valorChange = new EventEmitter<number>();
  protected readonly cinco = [1, 2, 3, 4, 5];
  protected sobre = 0;

  protected get textoLectura(): string {
    if (this.valor === null || this.valor === undefined) return 'Sin reseñas todavía';
    return `${this.valor.toFixed(1)} de 5 estrellas${this.total !== null ? `, ${this.total} reseñas` : ''}`;
  }

  protected relleno(n: number): string {
    const valor = this.valor ?? 0;
    return `${Math.max(0, Math.min(1, valor - (n - 1))) * 100}%`;
  }

  protected elegir(n: number): void {
    this.valor = n;
    this.valorChange.emit(n);
  }
}
