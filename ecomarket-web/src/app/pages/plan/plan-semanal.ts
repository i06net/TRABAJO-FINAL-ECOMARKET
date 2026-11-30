import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanSemanal } from '../../models/plan';
import { AvisosService } from '../../services/avisos.service';
import { PlanService } from '../../services/plan.service';
import { EcoShell } from '../../shared/eco-shell/eco-shell';
import { EstadoCarga } from '../../shared/estado-carga/estado-carga';
import { EstadoError } from '../../shared/estado-error/estado-error';
import { mensajeDe } from '../../shared/resenas/resenas';

/** Plan de comidas de lunes a domingo generado con IA (o reglas) segun las preferencias del usuario. */
@Component({
  selector: 'app-plan-semanal',
  standalone: true,
  imports: [EcoShell, RouterLink, DatePipe, EstadoCarga, EstadoError],
  templateUrl: './plan-semanal.html',
  styleUrl: './plan-semanal.css'
})
export class PlanSemanalPagina implements OnInit {
  private readonly planes = inject(PlanService);
  private readonly avisos = inject(AvisosService);

  plan: PlanSemanal | null = null;
  cargando = true;
  generando = false;
  error = '';
  errorGenerar = '';
  readonly momentos = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena' } as const;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.planes.ultimo().subscribe({
      next: plan => {
        this.plan = plan;
        this.cargando = false;
      },
      error: error => {
        this.cargando = false;
        this.error = mensajeDe(error, 'No se pudo cargar tu plan.');
      }
    });
  }

  generar(): void {
    this.generando = true;
    this.errorGenerar = '';
    this.planes.generar().subscribe({
      next: plan => {
        this.plan = plan;
        this.generando = false;
        this.avisos.exito(plan.origen === 'ia' ? 'Tu plan semanal está listo.' : 'Tu plan semanal está listo (armado con reglas locales).');
      },
      error: error => {
        this.generando = false;
        this.errorGenerar = mensajeDe(error, 'No se pudo generar el plan.');
      }
    });
  }

  caloriasDia(indice: number): number | null {
    const comidas = this.plan?.dias[indice]?.comidas ?? [];
    if (!comidas.length || comidas.some(comida => comida.calorias === null)) return null;
    return comidas.reduce((suma, comida) => suma + (comida.calorias ?? 0), 0);
  }
}
