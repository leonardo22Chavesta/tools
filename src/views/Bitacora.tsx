import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, BookOpen, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Encabezado,
  Field,
  IconButton,
  Modal,
  Opciones,
  SelectCuenta,
  Vacio,
  itemAnim,
} from '../components/ui';
import { useStore } from '../store';
import type { Cambio, Cuenta, EstadoCambio } from '../types';
import {
  ESTADO_LABEL,
  addDays,
  cambiosDeLaSemana,
  fechaCorta,
  hoyISO,
  ultimoValor,
} from '../utils';

type Borrador = Omit<Cambio, 'id'>;

function borradorInicial(cuentas: Cuenta[], inicial?: Partial<Cambio>): Borrador {
  const cuenta = cuentas.find((c) => c.id === inicial?.cuentaId) ?? cuentas[0];
  const hoy = hoyISO();
  return {
    cuentaId: cuenta?.id ?? 0,
    fecha: hoy,
    que: '',
    porque: '',
    kpi: cuenta?.kpis[0]?.nombre ?? '',
    antes: '',
    meta: '',
    revisarEl: addDays(hoy, 14),
    estado: 'en_prueba',
    resultado: '',
    aprendizaje: '',
    ...inicial,
  };
}

/* ---------- Registrar cambio ---------- */

export function CambioModal({
  abierto,
  onCerrar,
  inicial,
  onGuardado,
}: {
  abierto: boolean;
  onCerrar: () => void;
  inicial?: Partial<Cambio>;
  onGuardado?: (c: Cambio) => void;
}) {
  const { cuentas, cambios, semanas, crear, avisar } = useStore();
  const [f, setF] = useState<Borrador>(() => borradorInicial(cuentas, inicial));

  useEffect(() => {
    if (!abierto) return;
    const b = borradorInicial(cuentas, inicial);
    const prev = ultimoValor(semanas, b.cuentaId, b.kpi);
    setF({ ...b, antes: b.antes || (prev != null ? String(prev) : '') });
    // solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const cuenta = cuentas.find((c) => c.id === f.cuentaId);
  const yaEstaSemana = cambiosDeLaSemana(cambios, f.cuentaId);

  const set = (patch: Partial<Borrador>) => setF((x) => ({ ...x, ...patch }));

  const elegirCuenta = (id: number) => {
    const c = cuentas.find((x) => x.id === id);
    const kpi = c?.kpis.some((k) => k.nombre === f.kpi) ? f.kpi : (c?.kpis[0]?.nombre ?? '');
    const prev = ultimoValor(semanas, id, kpi);
    set({ cuentaId: id, kpi, antes: prev != null ? String(prev) : '' });
  };
  const elegirKpi = (kpi: string) => {
    const prev = ultimoValor(semanas, f.cuentaId, kpi);
    set({ kpi, antes: prev != null ? String(prev) : f.antes });
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.que.trim()) return avisar('Escribe qué cambiaste.');
    const nuevo = await crear('cambios', { ...f, que: f.que.trim(), porque: f.porque.trim() });
    if (nuevo) {
      avisar('Cambio registrado');
      onGuardado?.(nuevo);
      onCerrar();
    }
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Registrar cambio"
      pie={
        <>
          <Button variante="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-cambio">
            Guardar cambio
          </Button>
        </>
      }
    >
      <form id="form-cambio" className="form" onSubmit={guardar}>
        <div className="grid-2">
          <Field label="Cuenta">
            <SelectCuenta valor={f.cuentaId} onCambio={(v) => v !== 'todas' && elegirCuenta(v)} />
          </Field>
          <Field label="Fecha">
            <input type="date" className="input" value={f.fecha} onChange={(e) => set({ fecha: e.target.value })} />
          </Field>
        </div>

        <AnimatePresence>
          {yaEstaSemana >= 3 && (
            <motion.p
              className="nota nota-warn"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <AlertTriangle size={16} /> Ya llevas {yaEstaSemana} cambios esta semana en esta cuenta. Con más
              de 3 no sabrás cuál funcionó.
            </motion.p>
          )}
        </AnimatePresence>

        <Field label="¿Qué cambiaste?">
          <input
            className="input"
            autoFocus
            placeholder="Ej.: Pausé 12 keywords con 0 conversiones"
            value={f.que}
            onChange={(e) => set({ que: e.target.value })}
          />
        </Field>
        <Field label="¿Por qué? (tu hipótesis)">
          <textarea
            className="input"
            rows={2}
            placeholder="Ej.: gastaban S/150 sin convertir, el CPA debería bajar"
            value={f.porque}
            onChange={(e) => set({ porque: e.target.value })}
          />
        </Field>

        <div className="grid-3">
          <Field label="KPI que debe moverse">
            <select className="select" value={f.kpi} onChange={(e) => elegirKpi(e.target.value)}>
              {cuenta?.kpis.map((k) => (
                <option key={k.nombre}>{k.nombre}</option>
              ))}
            </select>
          </Field>
          <Field label="Valor antes">
            <input className="input" value={f.antes} onChange={(e) => set({ antes: e.target.value })} />
          </Field>
          <Field label="Meta">
            <input className="input" value={f.meta} onChange={(e) => set({ meta: e.target.value })} />
          </Field>
        </div>

        <Field label="¿Cuándo lo revisas?" ayuda="Sin fecha de revisión, el cambio nunca se evalúa.">
          <div className="row">
            <input
              type="date"
              className="input"
              value={f.revisarEl}
              onChange={(e) => set({ revisarEl: e.target.value })}
            />
            {[7, 14, 30].map((d) => (
              <button
                type="button"
                key={d}
                className={`chip chip-btn ${f.revisarEl === addDays(f.fecha, d) ? 'on' : ''}`}
                onClick={() => set({ revisarEl: addDays(f.fecha, d) })}
              >
                {d} días
              </button>
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Evaluar cambio ---------- */

export function EvaluarModal({ cambio, onCerrar }: { cambio: Cambio | null; onCerrar: () => void }) {
  const { cuentas, semanas, editar, avisar } = useStore();
  // conserva el último cambio para que la animación de salida no quede vacía
  const ultimo = useRef(cambio);
  if (cambio) ultimo.current = cambio;
  const c = ultimo.current;

  const [estado, setEstado] = useState<Exclude<EstadoCambio, 'en_prueba'>>('funciono');
  const [resultado, setResultado] = useState('');
  const [aprendizaje, setAprendizaje] = useState('');

  useEffect(() => {
    if (!cambio) return;
    const v = ultimoValor(semanas, cambio.cuentaId, cambio.kpi);
    setEstado('funciono');
    setResultado(v != null ? String(v) : '');
    setAprendizaje('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cambio?.id]);

  if (!c) return null;
  const cuenta = cuentas.find((x) => x.id === c.cuentaId);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    await editar('cambios', c.id, { estado, resultado, aprendizaje: aprendizaje.trim() });
    avisar('Evaluación guardada');
    onCerrar();
  };
  const extender = async () => {
    await editar('cambios', c.id, { revisarEl: addDays(hoyISO(), 7) });
    avisar('Lo vuelves a revisar en 7 días');
    onCerrar();
  };

  return (
    <Modal
      abierto={!!cambio}
      onCerrar={onCerrar}
      titulo="¿Funcionó?"
      pie={
        <>
          <Button variante="ghost" type="button" onClick={extender}>
            Necesito 7 días más
          </Button>
          <Button type="submit" form="form-evaluar">
            Guardar evaluación
          </Button>
        </>
      }
    >
      <form id="form-evaluar" className="form" onSubmit={guardar}>
        <div className="recordatorio">
          <span className="chip">{cuenta?.nombre}</span>
          <h3>{c.que}</h3>
          {c.porque && <p className="muted">{c.porque}</p>}
          <p className="kpi-line">
            <strong>{c.kpi}</strong> {c.antes || '?'} <ArrowRight size={14} /> meta {c.meta || '?'}
            <span className="muted"> · desde el {fechaCorta(c.fecha)}</span>
          </p>
        </div>

        <Field
          label={`Valor actual de ${c.kpi}`}
          ayuda={ultimoValor(semanas, c.cuentaId, c.kpi) != null ? 'Tomado de tu último scorecard.' : undefined}
        >
          <input className="input" value={resultado} onChange={(e) => setResultado(e.target.value)} />
        </Field>

        <Field label="Resultado">
          <Opciones
            id="estado-eval"
            valor={estado}
            onCambio={setEstado}
            opciones={[
              { valor: 'funciono', label: 'Funcionó' },
              { valor: 'sin_efecto', label: 'Sin efecto' },
              { valor: 'no_funciono', label: 'No funcionó' },
            ]}
          />
        </Field>

        <Field label="¿Qué aprendiste?" ayuda="Esto es lo que tu yo de la próxima semana va a leer.">
          <textarea
            className="input"
            rows={2}
            placeholder="Ej.: en esta cuenta las keywords genéricas no convierten"
            value={aprendizaje}
            onChange={(e) => setAprendizaje(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Vista ---------- */

export function EstadoBadge({ estado }: { estado: EstadoCambio }) {
  return <span className={`badge badge-${estado}`}>{ESTADO_LABEL[estado]}</span>;
}

export function Bitacora() {
  const { cambios, cuentas, borrar, avisar } = useStore();
  const [cuentaId, setCuentaId] = useState<number | 'todas'>('todas');
  const [filtro, setFiltro] = useState<'todos' | 'en_prueba' | 'evaluados'>('todos');
  const [nuevo, setNuevo] = useState(false);
  const [evaluando, setEvaluando] = useState<Cambio | null>(null);
  const hoy = hoyISO();

  const lista = cambios
    .filter((c) => cuentaId === 'todas' || c.cuentaId === cuentaId)
    .filter((c) =>
      filtro === 'todos' ? true : filtro === 'en_prueba' ? c.estado === 'en_prueba' : c.estado !== 'en_prueba',
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);

  return (
    <>
      <Encabezado
        titulo="Bitácora"
        sub="Cada cambio con su porqué y su fecha de revisión."
        accion={
          <Button onClick={() => setNuevo(true)} disabled={!cuentas.length}>
            <Plus size={16} /> Registrar cambio
          </Button>
        }
      />

      <div className="filtros">
        <SelectCuenta conTodas valor={cuentaId} onCambio={setCuentaId} />
        <Opciones
          id="filtro-bitacora"
          tamano="sm"
          valor={filtro}
          onCambio={setFiltro}
          opciones={[
            { valor: 'todos', label: 'Todos' },
            { valor: 'en_prueba', label: 'En prueba' },
            { valor: 'evaluados', label: 'Evaluados' },
          ]}
        />
      </div>

      {lista.length === 0 ? (
        <Vacio
          icono={BookOpen}
          titulo="Nada por aquí todavía"
          texto="Cuando cambies algo en una cuenta, anótalo aquí con su porqué."
        />
      ) : (
        <ul className="lista">
          <AnimatePresence initial={false}>
            {lista.map((c, i) => {
              const cuenta = cuentas.find((x) => x.id === c.cuentaId);
              const vencido = c.estado === 'en_prueba' && c.revisarEl <= hoy;
              return (
                <motion.li key={c.id} className={`card cambio ${vencido ? 'vencido' : ''}`} {...itemAnim(i)}>
                  <div className="cambio-top">
                    <span className="chip">{cuenta?.nombre ?? '—'}</span>
                    <span className="muted small">{fechaCorta(c.fecha)}</span>
                    <EstadoBadge estado={c.estado} />
                  </div>
                  <h3>{c.que}</h3>
                  {c.porque && <p className="muted">{c.porque}</p>}
                  <p className="kpi-line">
                    <strong>{c.kpi}</strong> {c.antes || '?'} <ArrowRight size={14} /> meta {c.meta || '?'}
                    {c.resultado && <span className="muted"> · real: {c.resultado}</span>}
                  </p>
                  {c.aprendizaje && (
                    <p className="aprendizaje">
                      <Lightbulb size={15} /> {c.aprendizaje}
                    </p>
                  )}
                  <div className="cambio-pie">
                    {c.estado === 'en_prueba' ? (
                      <>
                        <span className={`small ${vencido ? 'texto-warn' : 'muted'}`}>
                          {vencido ? 'Toca evaluarlo' : `Revisar el ${fechaCorta(c.revisarEl)}`}
                        </span>
                        <Button variante={vencido ? 'primary' : 'soft'} onClick={() => setEvaluando(c)}>
                          Evaluar
                        </Button>
                      </>
                    ) : (
                      <span />
                    )}
                    <IconButton
                      label="Eliminar"
                      className="borrar"
                      onClick={async () => {
                        if (!window.confirm('¿Eliminar este cambio de la bitácora?')) return;
                        await borrar('cambios', c.id);
                        avisar('Cambio eliminado');
                      }}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <CambioModal
        abierto={nuevo}
        onCerrar={() => setNuevo(false)}
        inicial={cuentaId !== 'todas' ? { cuentaId } : undefined}
      />
      <EvaluarModal cambio={evaluando} onCerrar={() => setEvaluando(null)} />
    </>
  );
}
