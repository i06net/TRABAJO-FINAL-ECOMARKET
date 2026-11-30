import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { FavoritoRequest, FavoritoResponse, RestriccionRequest } from '../models/favoritos';

@Injectable({
  providedIn: 'root'
})
export class UsuarioPreferenciasService {
  private readonly apiUrl = 'http://localhost:8080/api';

  constructor(private readonly http: HttpClient) {}

  guardarFavorito(request: FavoritoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/favoritos`, request, {
      headers: this.headers()
    });
  }

  listarFavoritos(): Observable<FavoritoResponse[]> {
    return this.http.get<FavoritoResponse[]>(`${this.apiUrl}/favoritos`, {
      headers: this.headers()
    });
  }

  quitarFavorito(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/favoritos/${id}`, {
      headers: this.headers()
    });
  }

  guardarRestriccion(request: RestriccionRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/restricciones`, request, {
      headers: this.headers()
    });
  }

  verificarCompatibilidad(publicacionId: number): Observable<{ compatible: boolean }> {
    return this.http.get<{ compatible: boolean }>(
      `${this.apiUrl}/catalogo/publicaciones/${publicacionId}/compatible`,
      { headers: this.headers() }
    );
  }

  private headers(): HttpHeaders {
    const token =
      localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
    return new HttpHeaders({ Authorization: `Bearer ${token ?? ''}` });
  }
}
