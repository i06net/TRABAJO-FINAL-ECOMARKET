import { Opcion } from './perfil';

export interface LecturaEtiqueta {
  ingredientes: string;
  etiquetas: Opcion[];
  alergenos: Opcion[];
  origen: 'ia' | 'reglas' | 'sin_ia';
  aviso: string | null;
}
