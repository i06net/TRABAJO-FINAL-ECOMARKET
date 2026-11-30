import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Reporte, RevisionReporteRequest } from '../models/reporte';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly apiUrl = 'http://localhost:8080/api/reportes';

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(this.apiUrl, { headers: this.headers() });
  }

  revisar(id: number, request: RevisionReporteRequest): Observable<Reporte> {
    return this.http.patch<Reporte>(`${this.apiUrl}/${id}/revision`, request, {
      headers: this.headers()
    });
  }

  private headers(): HttpHeaders {
    const token =
      localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
    return new HttpHeaders({ Authorization: `Bearer ${token ?? ''}` });
  }
}
