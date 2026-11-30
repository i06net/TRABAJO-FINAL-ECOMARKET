export interface SerieDia {
  fecha: string;
  visitas: number;
}

export interface RankingItem {
  id: number;
  nombre: string;
  visitas: number;
}

export interface PanelEstadisticas {
  dias: number;
  totalVisitas: number;
  visitasPorDia: SerieDia[];
  publicacionesMasVistas: RankingItem[];
  establecimientosMasVistos: RankingItem[];
  visitasPorOrigen: Record<string, number>;
  usuariosPorRol: Record<string, number>;
}
