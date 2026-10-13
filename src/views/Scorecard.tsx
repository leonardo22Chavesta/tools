import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, ChevronDown, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Button,
  CuentaTabs,
  Encabezado,
  Field,
  Modal,
  SelectCuenta,
  Sparkline,
  Vacio,
  ease,
} from '../components/ui';
import { useStore } from '../store';
import type { Semana } from '../types';
import {
  addDays,
  comparar,
  fechaCorta,
  formatNum,
  formatPct,
  historial,
  lunesDe,
  rangoSemana,
  semanaObjetivo,
  type Tono,
} from '../utils';

const COLOR_TONO: Record<Tono, string> = {
  good: 'var(--good)',
  bad: 'var(--bad)',
  flat: 'var(--muted)',
  none: 'var(--muted)',
};

/* ---------- Cargar KPIs de una semana ---------- */

export function SemanaModal({
  abierto,
  onCerrar,
  cuentaId: cuentaInicial,
  semana: semanaInicial,
}: {
  abierto: boolean;
  onCerrar: () => void;
  cuentaId?: number;
  semana?: string;
}) {
  const { cuentas, semanas, crear, editar, avisar } = useStore();
  const [cuentaId, setCuentaId] = useState(cuentaInicial ?? cuentas[0]?.id ?? 0);
  const [semana, setSemana] = useState(semanaInicial ?? semanaObjetivo());
  const [valores, setValores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!abierto) return;
    setCuentaId(cuentaInicial ?? cuentas[0]?.id ?? 0);
    setSemana(semanaInicial ?? semanaObjetivo());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const cuenta = cuentas.find((c) => c.id === cuentaId);
  const existente = semanas.find((s) => s.cuentaId === cuentaId && s.semana === semana);

  // al cambiar de cuenta o semana, precarga lo que ya existe
  useEffect(() => {
    if (!abierto) return;
    const v: Record<string, string> = {};
    for (const [k, n] of Object.entries(existente?.valores ?? {})) v[k] = n == null ? '' : String(n);
    setValores(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, cuentaId, semana, existente?.id]);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!cuenta) return;
    const parsed: Semana['valores'] = {};
    for (const k of cuenta.kpis) {
      const raw = (valores[k.nombre] ?? '').replace(/\s/g, '').replace(',', '.').replace('%', '');
      parsed[k.nombre] = raw === '' || isNaN(Number(raw)) ? null : Number(raw);
    }
    if (existente) await editar('semanas', existente.id, { valores: parsed });
    else await crear('semanas', { cuentaId, semana, valores: parsed });
    avisar(`KPIs de ${cuenta.nombre} guardados`);
    onCerrar();
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={existente ? 'Editar semana' : 'Cargar semana'}
      pie={
        <>
          <Button variante="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-semana">
            Guardar KPIs
          </Button>
        </>
      }
    >
      <form id="form-semana" className="form" onSubmit={guardar}>
        <div className="grid-2">
          <Field label="Cuenta">
            <SelectCuenta valor={cuentaId} onCambio={(v) => v !== 'todas' && setCuentaId(v)} />
          </Field>
          <Field label="Semana" ayuda={rangoSemana(semana)}>
            <input
              type="date"
              className="input"
              value={semana}
              onChange={(e) => e.target.value && setSemana(lunesDe(e.target.value))}
            />
          </Field>
        </div>
        <div className="grid-2">
          {cuenta?.kpis.map((k) => (
            <Field key={k.nombre} label={k.nombre}>
              <input
                className="input"
                inputMode="decimal"
                value={valores[k.nombre] ?? ''}
                onChange={(e) => setValores((v) => ({ ...v, [k.nombre]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Vista ---------- */

export function Scorecard() {
  const { cuentas, semanas } = useStore();
  const [cuentaId, setCuentaId] = useState(cuentas[0]?.id ?? 0);
  const [modal, setModal] = useState<{ semana?: string } | null>(null);
  const [verHistorial, setVerHistorial] = useState(false);

  const cuenta = cuentas.find((c) => c.id === cuentaId) ?? cuentas[0];
  if (!cuenta) return <Vacio icono={BarChart3} titulo="Primero crea una cuenta" />;

  const h = historial(semanas, cuenta.id);
  const actual = h[h.length - 1];
  const previa = actual && h.find((s) => s.semana === addDays(actual.semana, -7));
  const hace4 = actual && h.find((s) => s.semana === addDays(actual.semana, -28));
  // últimas 8 semanas, con huecos si falta alguna
  const ventana = actual ? Array.from({ length: 8 }, (_, i) => addDays(actual.semana, (i - 7) * 7)) : [];
  const tabla = h.slice(-6);

  return (
    <>
      <Encabezado
        titulo="Scorecard"
        sub="Los mismos números cada semana. Así sabes si mejoras sin reanalizar todo."
        accion={
          <Button onClick={() => setModal({})}>
            <Plus size={16} /> Cargar semana
          </Button>
        }
      />

      <CuentaTabs cuentas={cuentas} valor={cuenta.id} onCambio={setCuentaId} />

      <AnimatePresence mode="wait">
        <motion.div
          key={cuenta.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease }}
        >
          {!actual ? (
            <Vacio
              icono={BarChart3}
              titulo={`Sin datos de ${cuenta.nombre}`}
              texto="Carga los KPIs de la semana pasada para empezar a comparar."
              accion={<Button onClick={() => setModal({})}>Cargar primera semana</Button>}
            />
          ) : (
            <>
              <p className="muted semana-actual">Semana del {rangoSemana(actual.semana)}</p>
              <div className="kpi-grid">
                {cuenta.kpis.map((k, i) => {
                  const v = actual.valores[k.nombre];
                  const a = comparar(k.mejorSi, v, previa?.valores[k.nombre]);
                  const b = comparar(k.mejorSi, v, hace4?.valores[k.nombre]);
                  const serie = ventana.map(
                    (sem) => h.find((s) => s.semana === sem)?.valores[k.nombre] ?? null,
                  );
                  return (
                    <motion.div
                      key={k.nombre}
                      className="card kpi"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease, delay: i * 0.05 }}
                      whileHover={{ y: -3 }}
                    >
                      <span className="kpi-nombre">{k.nombre}</span>
                      <span className="kpi-valor">{formatNum(v)}</span>
                      <div className="kpi-deltas">
                        <span className={`delta delta-${a.tono}`}>
                          {formatPct(a.pct)} <small>vs sem. ant.</small>
                        </span>
                        <span className={`delta delta-${b.tono}`}>
                          {formatPct(b.pct)} <small>vs 4 sem.</small>
                        </span>
                      </div>
                      <Sparkline valores={serie} tono={COLOR_TONO[b.tono === 'none' ? a.tono : b.tono]} />
                    </motion.div>
                  );
                })}
              </div>

              <button className="toggle" onClick={() => setVerHistorial((x) => !x)}>
                <motion.span animate={{ rotate: verHistorial ? 180 : 0 }} transition={{ duration: 0.25 }}>
                  <ChevronDown size={16} />
                </motion.span>
                {verHistorial ? 'Ocultar historial' : 'Ver historial de 6 semanas'}
              </button>

              <AnimatePresence initial={false}>
                {verHistorial && (
                  <motion.div
                    className="tabla-wrap"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease }}
                  >
                    <table className="tabla">
                      <thead>
                        <tr>
                          <th>KPI</th>
                          {tabla.map((s) => (
                            <th key={s.id}>
                              <button
                                className="link"
                                title="Editar esta semana"
                                onClick={() => setModal({ semana: s.semana })}
                              >
                                {fechaCorta(s.semana)}
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cuenta.kpis.map((k) => (
                          <tr key={k.nombre}>
                            <td>{k.nombre}</td>
                            {tabla.map((s) => (
                              <td key={s.id}>{formatNum(s.valores[k.nombre])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <SemanaModal
        abierto={!!modal}
        onCerrar={() => setModal(null)}
        cuentaId={cuenta.id}
        semana={modal?.semana}
      />
    </>
  );
}
