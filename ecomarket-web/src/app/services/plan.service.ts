import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { PlanSemanal } from '../models/plan';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/ia/plan-semanal`;

  /** Devuelve null si el usuario aun no genero un plan (respuesta 204). */
  ultimo(): Observable<PlanSemanal | null> {
    return this.http.get<PlanSemanal | null>(this.url);
  }

  generar(): Observable<PlanSemanal> {
    return this.http.post<PlanSemanal>(this.url, {});
  }
}
