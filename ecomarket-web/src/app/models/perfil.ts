import { UsuarioSesion } from './auth';

export interface Perfil extends UsuarioSesion {
  fotoPerfil: string | null;
}

export interface Opcion {
  id: number;
  nombre: string;
}

export interface Restriccion {
  alergenoId: number;
  nombre: string;
  tipo: 'alergia' | 'intolerancia';
}
