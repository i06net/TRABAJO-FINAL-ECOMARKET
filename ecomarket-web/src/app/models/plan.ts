export interface PlanComidaItem {
  momento: 'desayuno' | 'almuerzo' | 'cena';
  publicacionId: number;
  nombre: string;
  establecimiento: string;
  precio: number | null;
  calorias: number | null;
}

export interface PlanDia {
  dia: number;
  nombreDia: string;
  comidas: PlanComidaItem[];
  nota: string | null;
}

export interface PlanSemanal {
  id: number;
  semanaInicio: string;
  origen: 'ia' | 'reglas';
  fechaGeneracion: string;
  dias: PlanDia[];
  aviso: string;
}
