import { Injectable, signal } from '@angular/core';

const CLAVE = 'ecomarket_comparar';
export const MAXIMO_COMPARAR = 2;

/** Productos elegidos para comparar lado a lado (maximo dos). */
@Injectable({ providedIn: 'root' })
export class ComparadorService {
  readonly seleccion = signal<number[]>(this.leer());

  contiene(id: number): boolean {
    return this.seleccion().includes(id);
  }

  /** Agrega o quita. Si ya hay dos, el mas antiguo sale. */
  alternar(id: number): void {
    const actual = this.seleccion();
    const nueva = actual.includes(id)
      ? actual.filter(item => item !== id)
      : [...actual, id].slice(-MAXIMO_COMPARAR);
    this.guardar(nueva);
  }

  limpiar(): void {
    this.guardar([]);
  }

  private guardar(ids: number[]): void {
    this.seleccion.set(ids);
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(ids));
    } catch {
      /* ignorar */
    }
  }

  private leer(): number[] {
    try {
      const valor: unknown = JSON.parse(sessionStorage.getItem(CLAVE) ?? '[]');
      return Array.isArray(valor)
        ? valor.filter((id): id is number => Number.isInteger(id)).slice(0, MAXIMO_COMPARAR)
        : [];
    } catch {
      return [];
    }
  }
}
