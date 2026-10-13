import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ListTodo, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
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
  spring,
} from '../components/ui';
import { useStore } from '../store';
import type { Pendiente } from '../types';
import { hoyISO, ordenPendientes, prioridad, puntaje } from '../utils';
import { CambioModal } from './Bitacora';

type Borrador = Omit<Pendiente, 'id'>;

/* ---------- Nuevo pendiente ---------- */

export function PendienteModal({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { cuentas, crear, avisar } = useStore();
  const nuevo = (): Borrador => ({
    cuentaId: cuentas[0]?.id ?? 0,
    tarea: '',
    kpi: cuentas[0]?.kpis[0]?.nombre ?? '',
    nota: '',
    impacto: 2,
    facilidad: 2,
    hecho: false,
    creado: hoyISO(),
  });
  const [f, setF] = useState<Borrador>(nuevo);
  useEffect(() => {
    if (abierto) setF(nuevo());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const set = (p: Partial<Borrador>) => setF((x) => ({ ...x, ...p }));
  const cuenta = cuentas.find((c) => c.id === f.cuentaId);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.tarea.trim()) return avisar('Escribe la tarea.');
    if (await crear('pendientes', { ...f, tarea: f.tarea.trim(), nota: f.nota.trim() })) {
      avisar('Pendiente guardado');
      onCerrar();
    }
  };

  const escala = [
    { valor: 1 as const, label: 'Bajo' },
    { valor: 2 as const, label: 'Medio' },
    { valor: 3 as const, label: 'Alto' },
  ];

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Nuevo pendiente"
      pie={
        <>
          <Button variante="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-pendiente">
            Guardar
          </Button>
        </>
      }
    >
      <form id="form-pendiente" className="form" onSubmit={guardar}>
        <Field label="¿Qué hay que hacer?">
          <input
            className="input"
            autoFocus
            placeholder="Ej.: Probar anuncios con precio en el título"
            value={f.tarea}
            onChange={(e) => set({ tarea: e.target.value })}
          />
        </Field>
        <div className="grid-2">
          <Field label="Cuenta">
            <SelectCuenta
              valor={f.cuentaId}
              onCambio={(v) => {
                if (v === 'todas') return;
                const c = cuentas.find((x) => x.id === v);
                set({ cuentaId: v, kpi: c?.kpis[0]?.nombre ?? '' });
              }}
            />
          </Field>
          <Field label="KPI que mueve">
            <select className="select" value={f.kpi} onChange={(e) => set({ kpi: e.target.value })}>
              {cuenta?.kpis.map((k) => (
                <option key={k.nombre}>{k.nombre}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Nota" ayuda="Ej.: subir el CTR aprovechando que el CPC está bajo">
          <input className="input" value={f.nota} onChange={(e) => set({ nota: e.target.value })} />
        </Field>
        <div className="grid-2">
          <Field label="Impacto">
            <Opciones id="impacto" valor={f.impacto} onCambio={(v) => set({ impacto: v })} opciones={escala} />
          </Field>
          <Field label="Facilidad">
            <Opciones id="facilidad" valor={f.facilidad} onCambio={(v) => set({ facilidad: v })} opciones={escala} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Item reutilizable (también lo usa Hoy) ---------- */

export function PendienteItem({
  p,
  i,
  onPasar,
  compacto = false,
}: {
  p: Pendiente;
  i: number;
  onPasar: (p: Pendiente) => void;
  compacto?: boolean;
}) {
  const { cuentas, editar, borrar, avisar } = useStore();
  const cuenta = cuentas.find((c) => c.id === p.cuentaId);
  const prio = prioridad(p);
  return (
    <motion.li className={`card pendiente ${p.hecho ? 'hecho' : ''}`} {...itemAnim(i)}>
      <motion.button
        className={`check ${p.hecho ? 'on' : ''}`}
        aria-label={p.hecho ? 'Marcar como no hecho' : 'Marcar como hecho'}
        whileTap={{ scale: 0.85 }}
        onClick={() => {
          void editar('pendientes', p.id, { hecho: !p.hecho });
          if (!p.hecho) avisar('¡Hecho!');
        }}
      >
        <AnimatePresence>
          {p.hecho && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>
              <Check size={14} strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <div className="pendiente-cuerpo">
        <h3>{p.tarea}</h3>
        <p className="muted small">
          {cuenta?.nombre}
          {p.kpi && ` · ${p.kpi}`}
          {!compacto && p.nota && ` · ${p.nota}`}
        </p>
      </div>

      <span className={`prio prio-${prio.toLowerCase()}`} title={`Impacto ${p.impacto} × facilidad ${p.facilidad}`}>
        {puntaje(p)}
      </span>

      {!p.hecho && (
        <Button variante="soft" className="btn-sm" onClick={() => onPasar(p)} title="Pasar a la bitácora">
          Hacer <ArrowRight size={14} />
        </Button>
      )}
      {!compacto && (
        <IconButton
          label="Eliminar"
          className="borrar"
          onClick={async () => {
            if (!window.confirm('¿Eliminar este pendiente?')) return;
            await borrar('pendientes', p.id);
          }}
        >
          <Trash2 size={16} />
        </IconButton>
      )}
    </motion.li>
  );
}

/** Abre la bitácora prellenada y, al guardar, marca el pendiente como hecho */
export function usePasarABitacora() {
  const { editar } = useStore();
  const [origen, setOrigen] = useState<Pendiente | null>(null);
  const modal = (
    <CambioModal
      abierto={!!origen}
      onCerrar={() => setOrigen(null)}
      inicial={origen ? { cuentaId: origen.cuentaId, que: origen.tarea, kpi: origen.kpi, porque: origen.nota } : undefined}
      onGuardado={() => origen && void editar('pendientes', origen.id, { hecho: true })}
    />
  );
  return { pasar: setOrigen, modal };
}

/* ---------- Vista ---------- */

export function Pendientes() {
  const { pendientes, cuentas } = useStore();
  const [cuentaId, setCuentaId] = useState<number | 'todas'>('todas');
  const [verHechos, setVerHechos] = useState(false);
  const [nuevo, setNuevo] = useState(false);
  const { pasar, modal } = usePasarABitacora();

  const lista = pendientes
    .filter((p) => cuentaId === 'todas' || p.cuentaId === cuentaId)
    .filter((p) => verHechos || !p.hecho)
    .sort((a, b) => Number(a.hecho) - Number(b.hecho) || ordenPendientes(a, b));

  return (
    <>
      <Encabezado
        titulo="Pendientes"
        sub="Todo lo que se te ocurra, fuera de tu cabeza. Se ordena solo por impacto × facilidad."
        accion={
          <Button onClick={() => setNuevo(true)} disabled={!cuentas.length}>
            <Plus size={16} /> Nuevo pendiente
          </Button>
        }
      />

      <div className="filtros">
        <SelectCuenta conTodas valor={cuentaId} onCambio={setCuentaId} />
        <Opciones
          id="ver-hechos"
          tamano="sm"
          valor={verHechos ? 1 : 0}
          onCambio={(v) => setVerHechos(v === 1)}
          opciones={[
            { valor: 0, label: 'Por hacer' },
            { valor: 1, label: 'Incluir hechos' },
          ]}
        />
      </div>

      {lista.length === 0 ? (
        <Vacio icono={ListTodo} titulo="Sin pendientes" texto="Anota aquí las ideas para no olvidarlas." />
      ) : (
        <ul className="lista">
          <AnimatePresence initial={false}>
            {lista.map((p, i) => (
              <PendienteItem key={p.id} p={p} i={i} onPasar={pasar} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <PendienteModal abierto={nuevo} onCerrar={() => setNuevo(false)} />
      {modal}
    </>
  );
}
