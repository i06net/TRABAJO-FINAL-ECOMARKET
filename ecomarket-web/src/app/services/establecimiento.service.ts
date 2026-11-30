import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Establecimiento, EstablecimientoRequest } from '../models/establecimiento';

@Injectable({
  providedIn: 'root'
})
export class EstablecimientoService {
  private readonly apiUrl = 'http://localhost:8080/api/establecimientos';

  constructor(private readonly http: HttpClient) {}

  listar(distrito?: string): Observable<Establecimiento[]> {
    let params = new HttpParams();
    if (distrito) {
      params = params.set('distrito', distrito);
    }
    return this.http.get<Establecimiento[]>(this.apiUrl, { params });
  }

  propios(): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/propios`, {
      headers: this.headers()
    });
  }

  registrar(request: EstablecimientoRequest): Observable<Establecimiento> {
    return this.http.post<Establecimiento>(this.apiUrl, request, {
      headers: this.headers()
    });
  }

  actualizar(id: number, request: EstablecimientoRequest): Observable<Establecimiento> {
    return this.http.put<Establecimiento>(`${this.apiUrl}/${id}`, request, {
      headers: this.headers()
    });
  }

  guardarHorario(
    id: number,
    diaSemana: number,
    horaApertura: string,
    horaCierre: string
  ): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/horarios`, {
      diaSemana,
      horaApertura,
      horaCierre
    }, { headers: this.headers() });
  }

  quitarHorario(id: number, diaSemana: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/horarios/${diaSemana}`, {
      headers: this.headers()
    });
  }

  revisar(id: number, estado: 'pendiente' | 'cambios' | 'aprobada' | 'rechazada', observaciones: string) {
    return this.http.patch<Establecimiento>(`${this.apiUrl}/${id}/revision`, {
      estado,
      observaciones
    }, { headers: this.headers() });
  }

  private headers(): HttpHeaders {
    const token =
      localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
    return new HttpHeaders({
      Authorization: `Bearer ${token ?? ''}`
    });
  }
}
