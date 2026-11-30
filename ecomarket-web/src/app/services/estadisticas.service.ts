import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { PanelEstadisticas } from '../models/estadisticas';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private readonly http = inject(HttpClient);

  negocio(establecimientoId: number, dias: number): Observable<PanelEstadisticas> {
    const params = new HttpParams().set('establecimientoId', establecimientoId).set('dias', dias);
    return this.http.get<PanelEstadisticas>(`${API_URL}/estadisticas/negocio`, { params });
  }

  plataforma(dias: number): Observable<PanelEstadisticas> {
    return this.http.get<PanelEstadisticas>(`${API_URL}/estadisticas/plataforma`, {
      params: new HttpParams().set('dias', dias)
    });
  }
}
