import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Resena, ResenaRequest } from '../models/resena';

@Injectable({ providedIn: 'root' })
export class ResenasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/resenas`;

  listar(objetivo: { establecimientoId?: number; publicacionId?: number }): Observable<Resena[]> {
    let params = new HttpParams();
    if (objetivo.establecimientoId) params = params.set('establecimientoId', objetivo.establecimientoId);
    if (objetivo.publicacionId) params = params.set('publicacionId', objetivo.publicacionId);
    return this.http.get<Resena[]>(this.url, { params });
  }

  guardar(request: ResenaRequest): Observable<Resena> {
    return this.http.post<Resena>(this.url, request);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
