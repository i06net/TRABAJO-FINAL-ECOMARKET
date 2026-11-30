import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { API_URL } from '../api';
import { Opcion } from '../models/perfil';

/** Catalogos de alergenos y etiquetas, cacheados durante la sesion. */
@Injectable({ providedIn: 'root' })
export class ReferenciasService {
  private readonly http = inject(HttpClient);
  readonly alergenos$: Observable<Opcion[]> = this.http
    .get<Opcion[]>(`${API_URL}/alergenos`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));
  readonly etiquetas$: Observable<Opcion[]> = this.http
    .get<Opcion[]>(`${API_URL}/etiquetas`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));
}
