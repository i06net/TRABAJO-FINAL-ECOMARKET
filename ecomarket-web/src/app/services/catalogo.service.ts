import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MenuPlatoRequest, MenuRequest, Publicacion, PublicacionRequest } from '../models/publicacion';

@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private readonly apiUrl = 'http://localhost:8080/api/catalogo';

  constructor(private readonly http: HttpClient) {}

  listarPublicadas(): Observable<Publicacion[]> {
    return this.http.get<Publicacion[]>(`${this.apiUrl}/publicaciones`);
  }

  registrarPublicacion(request: PublicacionRequest): Observable<Publicacion> {
    return this.http.post<Publicacion>(`${this.apiUrl}/publicaciones`, request, {
      headers: this.headers()
    });
  }

  actualizarPublicacion(id: number, request: PublicacionRequest): Observable<Publicacion> {
    return this.http.put<Publicacion>(`${this.apiUrl}/publicaciones/${id}`, request, {
      headers: this.headers()
    });
  }

  registrarMenu(request: MenuRequest): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/menus`, request, {
      headers: this.headers()
    });
  }

  asociarPlato(request: MenuPlatoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/menus/platos`, request, {
      headers: this.headers()
    });
  }

  ocultar(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/publicaciones/${id}/ocultar`, {}, {
      headers: this.headers()
    });
  }

  private headers(): HttpHeaders {
    const token =
      localStorage.getItem('ecomarket_token') ?? sessionStorage.getItem('ecomarket_token');
    return new HttpHeaders({ Authorization: `Bearer ${token ?? ''}` });
  }
}
