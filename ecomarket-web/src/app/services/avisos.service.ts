import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'exito' | 'error';
  enlace?: { texto: string; ruta: string };
}

/** Avisos flotantes breves (por ejemplo "Guardado en tus favoritos"). */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private siguiente = 1;
  readonly avisos = signal<Aviso[]>([]);

  exito(texto: string, enlace?: Aviso['enlace']): void {
    this.mostrar({ texto, tipo: 'exito', enlace });
  }

  error(texto: string): void {
    this.mostrar({ texto, tipo: 'error' });
  }

  cerrar(id: number): void {
    this.avisos.update(lista => lista.filter(aviso => aviso.id !== id));
  }

  private mostrar(aviso: Omit<Aviso, 'id'>): void {
    const id = this.siguiente++;
    this.avisos.update(lista => [...lista.slice(-2), { ...aviso, id }]);
    setTimeout(() => this.cerrar(id), aviso.tipo === 'error' ? 7000 : 4500);
  }
}
