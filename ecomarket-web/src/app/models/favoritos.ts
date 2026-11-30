export interface FavoritoRequest {
  publicacionId: number | null;
  establecimientoId: number | null;
}

export interface FavoritoResponse {
  id: number;
  fechaGuardado: string;
  publicacionId: number | null;
  publicacionNombre: string | null;
  publicacionCategoria: string | null;
  precio: number | null;
  establecimientoId: number | null;
  establecimientoNombre: string | null;
  establecimientoTipo: 'comercio' | 'restaurante' | null;
  establecimientoCategoria: string | null;
  establecimientoDireccion: string | null;
}

export interface RestriccionRequest {
  alergenoId: number;
  tipo: 'alergia' | 'intolerancia';
}
