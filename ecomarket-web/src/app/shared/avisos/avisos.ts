import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisosService } from '../../services/avisos.service';

@Component({
  selector: 'app-avisos',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="avisos" aria-live="polite">
      @for (aviso of avisos.avisos(); track aviso.id) {
        <div class="aviso" [class.error]="aviso.tipo === 'error'" [attr.role]="aviso.tipo === 'error' ? 'alert' : 'status'">
          <p>{{ aviso.texto }}
            @if (aviso.enlace) { <a [routerLink]="aviso.enlace.ruta" (click)="avisos.cerrar(aviso.id)">{{ aviso.enlace.texto }}</a> }
          </p>
          <button type="button" aria-label="Cerrar aviso" (click)="avisos.cerrar(aviso.id)">×</button>
        </div>
      }
    </div>
  `
})
export class Avisos {
  protected readonly avisos = inject(AvisosService);
}
