export interface Categoria {
  id: number;
  nombre: string;
  ambito: 'establecimiento' | 'producto' | 'plato';
}

export interface CategoriaRequest {
  nombre: string;
  ambito: 'establecimiento' | 'producto' | 'plato';
}
