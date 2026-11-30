export interface Publicacion {
  id: number;
  establecimientoId: number;
  categoriaId: number;
  categoria: string;
  nombre: string;
  descripcion: string | null;
  ingredientes: string | null;
  presentacion: string | null;
  precio: number | null;
  disponible: boolean;
  estado: 'borrador' | 'publicada' | 'oculta' | 'archivada';
  baseNutricional: 'porcion' | '100g' | '100ml' | null;
  calorias: number | null;
  proteinas: number | null;
  carbohidratos: number | null;
  azucares: number | null;
  grasas: number | null;
  fibra: number | null;
  sodio: number | null;
  imagenes?: string[];
  etiquetas?: string[];
  alergenos?: AlergenoDeclarado[];
  calificacionPromedio?: number | null;
  totalResenas?: number;
}

export interface AlergenoDeclarado {
  id: number;
  nombre: string;
  relacion: 'contiene' | 'puede_contener';
}

export interface PublicacionRequest {
  establecimientoId: number;
  categoriaId: number;
  nombre: string;
  descripcion: string;
  ingredientes: string;
  presentacion: string;
  precio: number | null;
  disponible: boolean;
  estado: 'borrador' | 'publicada' | 'oculta' | 'archivada';
  baseNutricional: 'porcion' | '100g' | '100ml' | null;
  calorias: number | null;
  proteinas: number | null;
  carbohidratos: number | null;
  azucares: number | null;
  grasas: number | null;
  fibra: number | null;
  sodio: number | null;
}

export interface MenuRequest {
  establecimientoId: number;
  nombre: string;
  descripcion: string;
  estado: 'borrador' | 'activo' | 'archivado';
}

export interface MenuPlatoRequest {
  menuId: number;
  publicacionId: number;
}
