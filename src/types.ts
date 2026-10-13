export type Plataforma = 'google' | 'meta';
export type Direccion = 'subir' | 'bajar' | 'neutral';

export interface KpiDef {
  nombre: string;
  mejorSi: Direccion;
}

export interface Cuenta {
  id: number;
  nombre: string;
  plataforma: Plataforma;
  /** 0 = lunes … 6 = domingo */
  diaRevision: number;
  kpis: KpiDef[];
}

export type EstadoCambio = 'en_prueba' | 'funciono' | 'no_funciono' | 'sin_efecto';

export interface Cambio {
  id: number;
  cuentaId: number;
  fecha: string;
  que: string;
  porque: string;
  kpi: string;
  antes: string;
  meta: string;
  revisarEl: string;
  estado: EstadoCambio;
  resultado: string;
  aprendizaje: string;
}

export interface Semana {
  id: number;
  cuentaId: number;
  /** lunes de la semana, YYYY-MM-DD */
  semana: string;
  valores: Record<string, number | null>;
}

export interface Pendiente {
  id: number;
  cuentaId: number;
  tarea: string;
  kpi: string;
  nota: string;
  impacto: 1 | 2 | 3;
  facilidad: 1 | 2 | 3;
  hecho: boolean;
  creado: string;
}
