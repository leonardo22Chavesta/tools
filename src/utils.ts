import type { Cambio, Cuenta, Direccion, KpiDef, Pendiente, Plataforma, Semana } from './types';

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const KPIS_POR_DEFECTO: Record<Plataforma, KpiDef[]> = {
  google: [
    { nombre: 'Gasto', mejorSi: 'neutral' },
    { nombre: 'Conversiones', mejorSi: 'subir' },
    { nombre: 'CPA', mejorSi: 'bajar' },
    { nombre: 'CTR', mejorSi: 'subir' },
    { nombre: 'Tasa de conversión', mejorSi: 'subir' },
    { nombre: 'Impr. perdidas por ranking', mejorSi: 'bajar' },
  ],
  meta: [
    { nombre: 'Gasto', mejorSi: 'neutral' },
    { nombre: 'Resultados', mejorSi: 'subir' },
    { nombre: 'Costo por resultado', mejorSi: 'bajar' },
    { nombre: 'CTR', mejorSi: 'subir' },
    { nombre: 'CPM', mejorSi: 'bajar' },
    { nombre: 'Frecuencia', mejorSi: 'bajar' },
  ],
};

export const PLATAFORMA_LABEL: Record<Plataforma, string> = {
  google: 'Google Ads',
  meta: 'Meta Ads',
};

export const ESTADO_LABEL: Record<Cambio['estado'], string> = {
  en_prueba: 'En prueba',
  funciono: 'Funcionó',
  no_funciono: 'No funcionó',
  sin_efecto: 'Sin efecto claro',
};

/* ---------- fechas (hora local, formato YYYY-MM-DD) ---------- */

export function toISO(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
export function parseISO(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const hoyISO = () => toISO(new Date());
export function addDays(s: string, n: number) {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
/** 0 = lunes … 6 = domingo */
export const diaSemana = (s: string) => (parseISO(s).getDay() + 6) % 7;
export const lunesDe = (s: string) => addDays(s, -diaSemana(s));
/** la última semana completa (lunes a domingo): la que se analiza */
export const semanaObjetivo = () => addDays(lunesDe(hoyISO()), -7);

export const fechaCorta = (s: string) =>
  parseISO(s).toLocaleDateString('es', { day: 'numeric', month: 'short' });
export const fechaLarga = (s: string) =>
  parseISO(s).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
export const rangoSemana = (lunes: string) =>
  `${fechaCorta(lunes)} – ${fechaCorta(addDays(lunes, 6))}`;

/* ---------- números y KPIs ---------- */

export const formatNum = (n: number | null | undefined) =>
  n == null ? '—' : n.toLocaleString('es', { maximumFractionDigits: 2 });

export type Tono = 'good' | 'bad' | 'flat' | 'none';

export function comparar(dir: Direccion, actual?: number | null, previo?: number | null) {
  if (actual == null || previo == null || previo === 0) return { pct: null, tono: 'none' as Tono };
  const pct = ((actual - previo) / Math.abs(previo)) * 100;
  let tono: Tono = 'flat';
  if (Math.abs(pct) >= 2 && dir !== 'neutral') {
    tono = (dir === 'subir') === pct > 0 ? 'good' : 'bad';
  }
  return { pct, tono };
}
export const formatPct = (pct: number | null) =>
  pct == null ? '—' : `${pct > 0 ? '+' : ''}${pct.toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`;

export function historial(semanas: Semana[], cuentaId: number) {
  return semanas
    .filter((s) => s.cuentaId === cuentaId)
    .sort((a, b) => a.semana.localeCompare(b.semana));
}

export function ultimoValor(semanas: Semana[], cuentaId: number, kpi: string) {
  const h = historial(semanas, cuentaId);
  for (let i = h.length - 1; i >= 0; i--) {
    const v = h[i].valores[kpi];
    if (v != null) return v;
  }
  return null;
}

/* ---------- pendientes ---------- */

export const puntaje = (p: Pendiente) => p.impacto * p.facilidad;
export function prioridad(p: Pendiente) {
  const s = puntaje(p);
  return s >= 6 ? 'Alta' : s >= 3 ? 'Media' : 'Baja';
}
export const ordenPendientes = (a: Pendiente, b: Pendiente) =>
  puntaje(b) - puntaje(a) || b.impacto - a.impacto || a.creado.localeCompare(b.creado);

/* ---------- cambios ---------- */

export const cambiosDeLaSemana = (cambios: Cambio[], cuentaId: number) => {
  const lunes = lunesDe(hoyISO());
  return cambios.filter((c) => c.cuentaId === cuentaId && lunesDe(c.fecha) === lunes).length;
};
export const vencidos = (cambios: Cambio[]) =>
  cambios
    .filter((c) => c.estado === 'en_prueba' && c.revisarEl <= hoyISO())
    .sort((a, b) => a.revisarEl.localeCompare(b.revisarEl));

/* ---------- exportar ---------- */

export function descargarCSV(nombre: string, filas: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? '' : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM + punto y coma: Excel en español lo abre bien
  const csv = '﻿' + filas.map((f) => f.map(esc).join(';')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nombre}-${hoyISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Texto para pegar en un chat o Proyecto de Claude, así no empiezas de cero. */
export function resumenParaClaude(
  cuentas: Cuenta[],
  cambios: Cambio[],
  semanas: Semana[],
  pendientes: Pendiente[],
) {
  const hoy = hoyISO();
  const out: string[] = [
    `# Resumen Bitácora Ads (${fechaLarga(hoy)})`,
    '',
    'Eres mi coach experto en Google Ads y Meta Ads. Con esta información: 1) evalúa los cambios con revisión vencida, 2) dime si cada cuenta mejora o está igual, 3) dame máximo 3 prioridades por cuenta, ordenadas por impacto y facilidad.',
  ];
  for (const c of cuentas) {
    out.push(
      '',
      `## ${c.nombre} (${PLATAFORMA_LABEL[c.plataforma]}), revisión los ${DIAS[c.diaRevision].toLowerCase()}`,
    );
    const h = historial(semanas, c.id);
    const act = h[h.length - 1];
    if (act) {
      const prev = h.find((s) => s.semana === addDays(act.semana, -7));
      const h4 = h.find((s) => s.semana === addDays(act.semana, -28));
      out.push(`KPIs semana ${rangoSemana(act.semana)} (vs semana anterior / vs hace 4 semanas):`);
      for (const k of c.kpis) {
        const v = act.valores[k.nombre];
        const a = comparar(k.mejorSi, v, prev?.valores[k.nombre]);
        const b = comparar(k.mejorSi, v, h4?.valores[k.nombre]);
        out.push(`- ${k.nombre}: ${formatNum(v)} (${formatPct(a.pct)} / ${formatPct(b.pct)})`);
      }
    } else out.push('Sin KPIs cargados todavía.');

    const propios = cambios.filter((x) => x.cuentaId === c.id);
    const enPrueba = propios.filter((x) => x.estado === 'en_prueba');
    if (enPrueba.length) {
      out.push('Cambios en prueba:');
      for (const x of enPrueba)
        out.push(
          `- [${x.fecha}] ${x.que}. Hipótesis: ${x.porque || '—'}. ${x.kpi}: ${x.antes || '?'} → meta ${x.meta || '?'}. Revisar el ${x.revisarEl}${x.revisarEl <= hoy ? ' (VENCIDO)' : ''}`,
        );
    }
    const evaluados = propios
      .filter((x) => x.estado !== 'en_prueba')
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 5);
    if (evaluados.length) {
      out.push('Últimos cambios evaluados:');
      for (const x of evaluados)
        out.push(
          `- ${x.que} → ${ESTADO_LABEL[x.estado]}${x.resultado ? ` (${x.kpi}: ${x.resultado})` : ''}${x.aprendizaje ? `. Aprendizaje: ${x.aprendizaje}` : ''}`,
        );
    }
    const pend = pendientes
      .filter((p) => p.cuentaId === c.id && !p.hecho)
      .sort(ordenPendientes)
      .slice(0, 5);
    if (pend.length) {
      out.push('Pendientes (impacto × facilidad):');
      for (const p of pend)
        out.push(`- (${puntaje(p)}) ${p.tarea}${p.kpi ? ` [${p.kpi}]` : ''}${p.nota ? `. ${p.nota}` : ''}`);
    }
  }
  return out.join('\n');
}
