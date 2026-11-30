export interface Reporte {
  id: number;
  publicacionId: number;
  publicacionNombre: string;
  establecimientoNombre: string;
  motivo: string;
  descripcion: string | null;
  estado: 'abierto' | 'en_revision' | 'resuelto' | 'descartado';
  accion: 'pedir_correccion' | 'descartar' | 'ocultar' | null;
  comentarioAdministrador: string | null;
  fechaReporte: string;
}

export interface RevisionReporteRequest {
  estado: Reporte['estado'];
  accion: Reporte['accion'];
  comentario: string;
}
