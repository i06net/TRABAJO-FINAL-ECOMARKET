import { Injectable, signal } from '@angular/core';

export type Tema = 'light' | 'dark';
const CLAVE = 'ecomarket_tema';

/** Modo claro/oscuro. Recuerda la eleccion; si no hay, sigue al sistema operativo. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  readonly tema = signal<Tema>(this.inicial());

  constructor() {
    this.aplicar(this.tema());
    // Sin eleccion guardada, el tema sigue los cambios del sistema operativo.
    if (typeof matchMedia === 'function') {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', evento => {
        if (this.guardado()) return;
        const tema: Tema = evento.matches ? 'dark' : 'light';
        this.tema.set(tema);
        this.aplicar(tema);
      });
    }
  }

  private guardado(): Tema | null {
    try {
      const valor = localStorage.getItem(CLAVE);
      return valor === 'light' || valor === 'dark' ? valor : null;
    } catch {
      return null;
    }
  }

  alternar(): void {
    const nuevo: Tema = this.tema() === 'dark' ? 'light' : 'dark';
    this.tema.set(nuevo);
    this.aplicar(nuevo);
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      /* sin almacenamiento: el tema dura la sesion */
    }
  }

  private inicial(): Tema {
    const guardado = this.guardado();
    if (guardado) return guardado;
    return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  private aplicar(tema: Tema): void {
    document.documentElement.dataset['theme'] = tema;
    // La meta color-scheme adapta barras de desplazamiento y controles nativos.
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', tema);
  }
}
