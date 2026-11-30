export interface Establecimiento {
  id: number;
  propietarioId: number;
  categoriaId: number;
  categoria: string;
  tipo: 'comercio' | 'restaurante';
  nombre: string;
  descripcion: string | null;
  direccion: string;
  distrito: string | null;
  latitud: number | null;
  longitud: number | null;
  telefono: string | null;
  correoContacto: string | null;
  rangoPrecio: number | null;
  estado: 'pendiente' | 'activo' | 'rechazado';
  fechaRegistro: string;
  imagenes?: string[];
  horarios?: Horario[];
  /** null cuando el establecimiento no registro horarios. */
  abiertoAhora?: boolean | null;
  calificacionPromedio?: number | null;
  totalResenas?: number;
}

export interface Horario {
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
}

export interface EstablecimientoRequest {
  categoriaId: number;
  tipo: 'comercio' | 'restaurante';
  nombre: string;
  descripcion: string;
  direccion: string;
  distrito: string;
  latitud: number | null;
  longitud: number | null;
  telefono: string;
  correoContacto: string;
  rangoPrecio: number | null;
}
