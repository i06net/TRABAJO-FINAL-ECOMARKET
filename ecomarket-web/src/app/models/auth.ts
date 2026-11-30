export interface UsuarioSesion {
  id: number;
  nombre: string;
  apellidos: string | null;
  correo: string;
  rol: 'consumidor' | 'comerciante' | 'restaurante' | 'administrador';
  estado: 'pendiente' | 'activo' | 'suspendido';
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioSesion;
}

export interface RegistroUsuarioRequest {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
  rol: 'consumidor' | 'comerciante' | 'restaurante';
}
