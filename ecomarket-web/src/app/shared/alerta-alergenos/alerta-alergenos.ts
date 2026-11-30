import { Component, Input } from '@angular/core';
import { Conflicto, textoConflicto } from '../../utils/alergenos';

/** Marca en rojo los alérgenos que chocan con las restricciones del usuario. */
@Component({
  selector: 'app-alerta-alergenos',
  standalone: true,
  template: `
    @if (conflictos.length) {
      <div class="alertas" role="note" [attr.aria-label]="'Atención: ' + textos">
        @for (conflicto of conflictos; track conflicto.nombre) {
          <span class="alerta-alergeno" [class.trazas]="conflicto.relacion === 'puede_contener'">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 2 1 21h22L12 2Zm1 15h-2v2h2v-2Zm0-8h-2v6h2V9Z"/></svg>
            {{ texto(conflicto) }}
          </span>
        }
      </div>
    }
  `,
  styles: [`.alertas{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}`]
})
export class AlertaAlergenos {
  @Input() conflictos: Conflicto[] = [];
  protected readonly texto = textoConflicto;

  protected get textos(): string {
    return this.conflictos.map(textoConflicto).join(', ');
  }
}
