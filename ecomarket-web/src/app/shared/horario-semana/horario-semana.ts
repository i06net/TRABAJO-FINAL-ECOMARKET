import { Component, Input } from '@angular/core';
import { Establecimiento } from '../../models/establecimiento';
import { diaIso, horaCorta, resumenHorario, semanaCompleta } from '../../utils/horarios';

/** Estado "abierto ahora" y tabla de la semana de un establecimiento. */
@Component({
  selector: 'app-horario-semana',
  standalone: true,
  template: `
    <section class="horario" aria-labelledby="titulo-horario">
      <h2 id="titulo-horario">Horario de atención</h2>
      <p class="chip-horario" [class.abierto]="establecimiento.abiertoAhora === true" [class.cerrado]="establecimiento.abiertoAhora === false">
        {{ resumen }}
      </p>
      @if (establecimiento.horarios?.length) {
        <table>
          <caption class="visualmente-oculto">Horario por día</caption>
          <tbody>
            @for (fila of semana; track fila.dia) {
              <tr [class.hoy]="fila.dia === hoy">
                <th scope="row">{{ fila.nombre }}@if (fila.dia === hoy) { <small>hoy</small> }</th>
                <td>{{ fila.horario ? hora(fila.horario.horaApertura) + ' – ' + hora(fila.horario.horaCierre) : 'Cerrado' }}</td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="texto-tenue">El establecimiento aún no publicó su horario.</p>
      }
    </section>
  `,
  styles: [`
    .horario{padding:20px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}
    h2{margin:0 0 10px;font-size:18px}
    table{width:100%;margin-top:14px;border-collapse:collapse;font-size:13px}
    th,td{padding:7px 0;border-top:1px solid var(--line);text-align:left;font-weight:400}
    td{text-align:right;color:var(--muted)}
    tr.hoy th,tr.hoy td{color:var(--ink);font-weight:700}
    small{margin-left:6px;padding:1px 6px;border-radius:8px;background:var(--soft-2);color:var(--green);font-size:10px}
    p{margin:0}
  `]
})
export class HorarioSemana {
  @Input({ required: true }) establecimiento!: Establecimiento;
  protected readonly hoy = diaIso(new Date());
  protected readonly hora = horaCorta;

  protected get resumen(): string {
    return resumenHorario(this.establecimiento);
  }

  protected get semana() {
    return semanaCompleta(this.establecimiento.horarios);
  }
}
