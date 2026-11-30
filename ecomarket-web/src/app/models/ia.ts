export interface Recomendacion {
  id: number;
  publicacionId: number | null;
  establecimientoId: number | null;
  motivo: string;
  puntuacion: number | null;
  valoracion: 'util' | 'no_util' | null;
  fechaGeneracion: string;
}
