import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Recomendacion } from '../models/ia';
import { LecturaEtiqueta } from '../models/lectura-etiqueta';
import { AlergenoRequestIa } from '../utils/lectura-etiqueta';

@Injectable({ providedIn: 'root' })
export class IaService {
  private readonly apiUrl = 'http://localhost:8080/api/ia';

  constructor(private readonly http: HttpClient) {}

  recomendar(): Observable<Recomendacion[]> {
    return this.http.get<Recomendacion[]>(`${this.apiUrl}/recomendaciones`, {
      headers: this.headers()
    });
  }

  valorar(id: number, valoracion: 'util' | 'no_util'): Observable<Recomendacion> {
    return this.http.patch<Recomendacion>(
      `${this.apiUrl}/recomendaciones/${id}/valoracion`,
      { valoracion },
      { headers: this.headers() }
    );
  }

  leerEtiqueta(imagen: string | null, texto: string): Observable<LecturaEtiqueta> {
    return this.http.post<LecturaEtiqueta>(`${this.apiUrl}/etiquetas/lectura`, { imagen, texto });
  }

  aplicarSugerencias(
    publicacionId: number,
    etiquetaIds: number[],
    alergenos: AlergenoRequestIa[]
  ): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/publicaciones/${publicacionId}/aplicar`, {
      etiquetaIds,
      alergenos
    });
  }

  private headers(): HttpHeaders {
    const token =
      localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
    return new HttpHeaders({ Authorization: `Bearer ${token ?? ''}` });
  }
}
