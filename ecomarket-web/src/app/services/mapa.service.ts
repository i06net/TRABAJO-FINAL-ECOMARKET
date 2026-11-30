import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Establecimiento } from '../models/establecimiento';

export interface EstadisticasResponse {
  visitasUltimos30Dias: number;
  visitasEstablecimiento?: number;
  visitasPublicacion?: number;
  visitasPorOrigen: Record<string, number>;
}

@Injectable({ providedIn: 'root' })
export class MapaService {
  private readonly apiUrl = 'http://localhost:8080/api';

  constructor(private readonly http: HttpClient) {}

  buscar(
    latitud?: number,
    longitud?: number,
    radioKm = 5,
    distrito?: string
  ): Observable<Establecimiento[]> {
    let params = new HttpParams().set('radioKm', radioKm);
    if (latitud !== undefined && longitud !== undefined) {
      params = params.set('latitud', latitud).set('longitud', longitud);
    }
    if (distrito) {
      params = params.set('distrito', distrito);
    }
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/mapa/establecimientos`, { params });
  }

  registrarVista(
    establecimientoId: number,
    origen: 'busqueda' | 'mapa' | 'recomendado' | 'directo'
  ): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/estadisticas/vistas`, {
      establecimientoId,
      origen
    });
  }

  registrarVistaPublicacion(
    publicacionId: number,
    origen: 'busqueda' | 'mapa' | 'recomendado' | 'directo'
  ): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/estadisticas/vistas`, { publicacionId, origen });
  }

  estadisticas(establecimientoId?: number): Observable<EstadisticasResponse> {
    let params = new HttpParams();
    if (establecimientoId !== undefined) {
      params = params.set('establecimientoId', establecimientoId);
    }
    return this.http.get<EstadisticasResponse>(`${this.apiUrl}/estadisticas`, { params });
  }
}
