import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Download, LogOut, Minus, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Button,
  Encabezado,
  Field,
  IconButton,
  Modal,
  Opciones,
  Vacio,
  itemAnim,
} from '../components/ui';
import { useStore } from '../store';
import type { Cuenta, Direccion, Plataforma } from '../types';
import { DIAS, ESTADO_LABEL, KPIS_POR_DEFECTO, PLATAFORMA_LABEL, descargarCSV } from '../utils';

type Borrador = Omit<Cuenta, 'id'>;

function CuentaModal({ cuenta, abierto, onCerrar }: { cuenta: Cuenta | null; abierto: boolean; onCerrar: () => void }) {
  const { crear, editar, borrar, avisar } = useStore();
  const [f, setF] = useState<Borrador>({ nombre: '', plataforma: 'google', diaRevision: 0, kpis: KPIS_POR_DEFECTO.google });

  useEffect(() => {
    if (!abierto) return;
    setF(
      cuenta
        ? { nombre: cuenta.nombre, plataforma: cuenta.plataforma, diaRevision: cuenta.diaRevision, kpis: cuenta.kpis }
        : { nombre: '', plataforma: 'google', diaRevision: 0, kpis: KPIS_POR_DEFECTO.google },
    );
  }, [abierto, cuenta]);

  const set = (p: Partial<Borrador>) => setF((x) => ({ ...x, ...p }));
  const setKpi = (i: number, p: Partial<Borrador['kpis'][number]>) =>
    set({ kpis: f.kpis.map((k, j) => (j === i ? { ...k, ...p } : k)) });

  const cambiarPlataforma = (pl: Plataforma) => {
    const sinTocar = JSON.stringify(f.kpis) === JSON.stringify(KPIS_POR_DEFECTO[f.plataforma]);
    set({ plataforma: pl, kpis: sinTocar ? KPIS_POR_DEFECTO[pl] : f.kpis });
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const kpis = f.kpis.map((k) => ({ ...k, nombre: k.nombre.trim() })).filter((k) => k.nombre);
    if (!f.nombre.trim()) return avisar('Ponle un nombre a la cuenta.');
    if (!kpis.length) return avisar('Agrega al menos un KPI.');
    const data = { ...f, nombre: f.nombre.trim(), kpis };
    if (cuenta) await editar('cuentas', cuenta.id, data);
    else await crear('cuentas', data);
    avisar('Cuenta guardada');
    onCerrar();
  };

  const eliminar = async () => {
    if (!cuenta) return;
    if (!window.confirm(`¿Eliminar ${cuenta.nombre} y todo su historial? No se puede deshacer.`)) return;
    await borrar('cuentas', cuenta.id);
    avisar('Cuenta eliminada');
    onCerrar();
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={cuenta ? 'Editar cuenta' : 'Nueva cuenta'}
      pie={
        <>
          {cuenta && (
            <Button variante="danger" type="button" onClick={eliminar} className="mr-auto">
              Eliminar
            </Button>
          )}
          <Button variante="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-cuenta">
            Guardar
          </Button>
        </>
      }
    >
      <form id="form-cuenta" className="form" onSubmit={guardar}>
        <Field label="Nombre" ayuda="Si un cliente usa Google y Meta, crea una cuenta por plataforma.">
          <input className="input" autoFocus value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} />
        </Field>
        <div className="grid-2">
          <Field label="Plataforma">
            <Opciones
              id="plataforma"
              valor={f.plataforma}
              onCambio={cambiarPlataforma}
              opciones={[
                { valor: 'google', label: 'Google Ads' },
                { valor: 'meta', label: 'Meta Ads' },
              ]}
            />
          </Field>
          <Field label="Día de revisión semanal">
            <select className="select" value={f.diaRevision} onChange={(e) => set({ diaRevision: Number(e.target.value) })}>
              {DIAS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="field">
          <span className="field-label">KPIs (máximo 6 recomendado)</span>
          <ul className="kpi-editor">
            <AnimatePresence initial={false}>
              {f.kpis.map((k, i) => (
                <motion.li
                  key={i}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <input className="input" value={k.nombre} onChange={(e) => setKpi(i, { nombre: e.target.value })} />
                  <Opciones<Direccion>
                    id={`dir-${i}`}
                    tamano="sm"
                    valor={k.mejorSi}
                    onCambio={(v) => setKpi(i, { mejorSi: v })}
                    opciones={[
                      { valor: 'subir', label: <ArrowUp size={14} aria-label="Mejor si sube" /> },
                      { valor: 'bajar', label: <ArrowDown size={14} aria-label="Mejor si baja" /> },
                      { valor: 'neutral', label: <Minus size={14} aria-label="Neutral" /> },
                    ]}
                  />
                  <IconButton label="Quitar KPI" type="button" onClick={() => set({ kpis: f.kpis.filter((_, j) => j !== i) })}>
                    <Trash2 size={15} />
                  </IconButton>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <small className="muted">La flecha indica si es mejor que suba o que baje. Así se pintan verde o rojo.</small>
          <Button
            variante="ghost"
            type="button"
            className="btn-sm self-start"
            onClick={() => set({ kpis: [...f.kpis, { nombre: '', mejorSi: 'subir' }] })}
          >
            <Plus size={14} /> Agregar KPI
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function Cuentas() {
  const { cuentas, cambios, semanas, pendientes, sesion, salir } = useStore();
  const [editando, setEditando] = useState<Cuenta | null>(null);
  const [abierto, setAbierto] = useState(false);
  const abrir = (c: Cuenta | null) => {
    setEditando(c);
    setAbierto(true);
  };
  const nombre = (id: number) => cuentas.find((c) => c.id === id)?.nombre ?? '';

  const exportar = {
    bitacora: () =>
      descargarCSV('bitacora', [
        ['Fecha', 'Cuenta', 'Qué cambié', 'Por qué', 'KPI', 'Antes', 'Meta', 'Revisar el', 'Estado', 'Resultado', 'Aprendizaje'],
        ...cambios.map((c) => [c.fecha, nombre(c.cuentaId), c.que, c.porque, c.kpi, c.antes, c.meta, c.revisarEl, ESTADO_LABEL[c.estado], c.resultado, c.aprendizaje]),
      ]),
    scorecard: () =>
      descargarCSV('scorecard', [
        ['Semana', 'Cuenta', 'KPI', 'Valor'],
        ...semanas.flatMap((s) => Object.entries(s.valores).map(([k, v]) => [s.semana, nombre(s.cuentaId), k, v])),
      ]),
    pendientes: () =>
      descargarCSV('pendientes', [
        ['Creado', 'Cuenta', 'Tarea', 'KPI', 'Nota', 'Impacto', 'Facilidad', 'Hecho'],
        ...pendientes.map((p) => [p.creado, nombre(p.cuentaId), p.tarea, p.kpi, p.nota, p.impacto, p.facilidad, p.hecho ? 'Sí' : 'No']),
      ]),
  };

  return (
    <>
      <Encabezado
        titulo="Cuentas"
        sub="Cada cuenta tiene un día fijo. Ese día, la pantalla Hoy te guía paso a paso."
        accion={
          <Button onClick={() => abrir(null)}>
            <Plus size={16} /> Nueva cuenta
          </Button>
        }
      />

      {cuentas.length === 0 ? (
        <Vacio icono={Users} titulo="Sin cuentas" texto="Crea la primera para empezar." />
      ) : (
        <ul className="cuentas-grid">
          {cuentas.map((c, i) => (
            <motion.li key={c.id} className="card cuenta" {...itemAnim(i)} whileHover={{ y: -3 }}>
              <div className="cuenta-top">
                <h3>{c.nombre}</h3>
                <IconButton label="Editar" onClick={() => abrir(c)}>
                  <Pencil size={15} />
                </IconButton>
              </div>
              <p className="muted small">
                <span className={`dot dot-${c.plataforma}`} /> {PLATAFORMA_LABEL[c.plataforma]} · {DIAS[c.diaRevision]}
              </p>
              <div className="chips">
                {c.kpis.map((k) => (
                  <span key={k.nombre} className="chip chip-sm">
                    {k.nombre}
                  </span>
                ))}
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      <section className="seccion">
        <h2>Tu rutina</h2>
        <div className="rutina">
          <div>
            <strong>Cada día · 10 min</strong>
            <p className="muted">Mira gasto, presupuesto y algo raro. Si cambias algo, anótalo.</p>
          </div>
          <div>
            <strong>Día de la cuenta · 30 min</strong>
            <p className="muted">Hoy te muestra 3 pasos: cargar KPIs, evaluar cambios y decidir hasta 3 nuevos.</p>
          </div>
          <div>
            <strong>Fin de mes</strong>
            <p className="muted">Usa "Resumen para Claude" para preparar el informe del cliente.</p>
          </div>
        </div>
      </section>

      <section className="seccion">
        <h2>Respaldo</h2>
        <p className="muted">Descarga tus datos en CSV para abrirlos en Excel o Sheets.</p>
        <div className="row">
          <Button variante="soft" onClick={exportar.bitacora}>
            <Download size={15} /> Bitácora
          </Button>
          <Button variante="soft" onClick={exportar.scorecard}>
            <Download size={15} /> Scorecard
          </Button>
          <Button variante="soft" onClick={exportar.pendientes}>
            <Download size={15} /> Pendientes
          </Button>
        </div>
      </section>

      <section className="seccion">
        <h2>Sesión</h2>
        <p className="muted">Conectado como {sesion?.user.email}</p>
        <Button variante="ghost" onClick={() => void salir()}>
          <LogOut size={15} /> Cerrar sesión
        </Button>
      </section>

      <CuentaModal cuenta={editando} abierto={abierto} onCerrar={() => setAbierto(false)} />
    </>
  );
}
