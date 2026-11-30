import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Error con explicacion y accion para reintentar. */
@Component({
  selector: 'app-estado-error',
  standalone: true,
  template: `
    <section class="estado-error" role="alert">
      <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 2 1 21h22L12 2Zm0 6 .01 0L13 15h-2l.99-7ZM11 17h2v2h-2v-2Z"/></svg>
      <div>
        <h2>{{ titulo }}</h2>
        <p>{{ mensaje }}</p>
        @if (sugerencia) { <p class="sugerencia">{{ sugerencia }}</p> }
      </div>
      @if (reintentable) {
        <button type="button" class="boton principal" (click)="reintentar.emit()">Reintentar</button>
      }
    </section>
  `,
  styles: [`
    .estado-error{display:flex;gap:16px;align-items:flex-start;margin:12px 0 20px;padding:18px 20px;border:1px solid var(--danger);border-radius:16px;background:var(--danger-soft);color:var(--danger)}
    .estado-error>div{flex:1}
    h2{margin:0 0 4px;font-size:16px;color:var(--danger)}
    p{margin:0;color:var(--ink);font-size:14px;line-height:1.45}
    .sugerencia{margin-top:6px;color:var(--muted);font-size:13px}
    @media(max-width:600px){.estado-error{flex-wrap:wrap}}
  `]
})
export class EstadoError {
  @Input() titulo = 'No pudimos cargar esta información';
  @Input() mensaje = '';
  @Input() sugerencia = 'Revisa que la API esté encendida en http://localhost:8080 y vuelve a intentarlo.';
  @Input() reintentable = true;
  @Output() readonly reintentar = new EventEmitter<void>();
}
