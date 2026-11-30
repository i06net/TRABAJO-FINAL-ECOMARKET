export interface Resena {
  id: number;
  autor: string;
  calificacion: number;
  comentario: string | null;
  fecha: string;
  propia: boolean;
}

export interface ResenaRequest {
  establecimientoId: number | null;
  publicacionId: number | null;
  calificacion: number;
  comentario: string;
}
