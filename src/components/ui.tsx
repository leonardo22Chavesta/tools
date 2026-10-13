import { AnimatePresence, motion, type HTMLMotionProps, type Transition } from 'framer-motion';
import { X, type LucideIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useStore } from '../store';
import type { Cuenta } from '../types';

export const spring: Transition = { type: 'spring', stiffness: 480, damping: 36 };
export const ease = [0.22, 1, 0.36, 1] as const;

/* ---------- Botón con micro-interacción ---------- */

type Variante = 'primary' | 'soft' | 'ghost' | 'danger';

export function Button({
  variante = 'primary',
  className = '',
  ...rest
}: HTMLMotionProps<'button'> & { variante?: Variante }) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={spring}
      className={`btn btn-${variante} ${className}`}
      {...rest}
    />
  );
}

export function IconButton({
  label,
  className = '',
  ...rest
}: HTMLMotionProps<'button'> & { label: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      transition={spring}
      className={`icon-btn ${className}`}
      aria-label={label}
      title={label}
      {...rest}
    />
  );
}

/* ---------- Encabezado de cada vista ---------- */

export function Encabezado({ titulo, sub, accion }: { titulo: string; sub?: string; accion?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{titulo}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {accion}
    </header>
  );
}

/* ---------- Modal ---------- */

export function Modal({
  abierto,
  onCerrar,
  titulo,
  children,
  pie,
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  children: ReactNode;
  pie?: ReactNode;
}) {
  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [abierto, onCerrar]);

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          className="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={onCerrar}
        >
          <motion.div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <header className="modal-head">
              <h2>{titulo}</h2>
              <IconButton label="Cerrar" onClick={onCerrar}>
                <X size={18} />
              </IconButton>
            </header>
            <div className="modal-body">{children}</div>
            {pie && <footer className="modal-foot">{pie}</footer>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Formularios ---------- */

export function Field({ label, ayuda, children }: { label: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {ayuda && <small className="muted">{ayuda}</small>}
    </label>
  );
}

/** Control segmentado con la "píldora" que se desliza */
export function Opciones<T extends string | number>({
  id,
  valor,
  onCambio,
  opciones,
  tamano = 'md',
}: {
  id: string;
  valor: T;
  onCambio: (v: T) => void;
  opciones: { valor: T; label: ReactNode }[];
  tamano?: 'sm' | 'md';
}) {
  return (
    <div className={`segmented segmented-${tamano}`} role="radiogroup">
      {opciones.map((o) => {
        const on = o.valor === valor;
        return (
          <button
            type="button"
            role="radio"
            aria-checked={on}
            key={String(o.valor)}
            className={on ? 'on' : ''}
            onClick={() => onCambio(o.valor)}
          >
            {on && <motion.span layoutId={`seg-${id}`} className="seg-pill" transition={spring} />}
            <span className="seg-label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SelectCuenta({
  valor,
  onCambio,
  conTodas = false,
}: {
  valor: number | 'todas';
  onCambio: (v: number | 'todas') => void;
  conTodas?: boolean;
}) {
  const { cuentas } = useStore();
  return (
    <select
      className="select"
      value={valor}
      onChange={(e) => onCambio(e.target.value === 'todas' ? 'todas' : Number(e.target.value))}
    >
      {conTodas && <option value="todas">Todas las cuentas</option>}
      {cuentas.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nombre}
        </option>
      ))}
    </select>
  );
}

/** Pestañas de cuentas con indicador animado */
export function CuentaTabs({
  cuentas,
  valor,
  onCambio,
}: {
  cuentas: Cuenta[];
  valor: number;
  onCambio: (id: number) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {cuentas.map((c) => {
        const on = c.id === valor;
        return (
          <button
            key={c.id}
            role="tab"
            aria-selected={on}
            className={`tab ${on ? 'on' : ''}`}
            onClick={() => onCambio(c.id)}
          >
            {on && <motion.span layoutId="cuenta-tab" className="tab-pill" transition={spring} />}
            <span className="seg-label">{c.nombre}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Estados ---------- */

export function Vacio({ icono: Icono, titulo, texto, accion }: {
  icono: LucideIcon;
  titulo: string;
  texto?: string;
  accion?: ReactNode;
}) {
  return (
    <motion.div
      className="empty"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease }}
    >
      <motion.div
        className="empty-icon"
        initial={{ scale: 0.6, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.1 }}
      >
        <Icono size={22} />
      </motion.div>
      <h3>{titulo}</h3>
      {texto && <p className="muted">{texto}</p>}
      {accion}
    </motion.div>
  );
}

/** Animación de entrada escalonada para items de listas */
export const itemAnim = (i: number) => ({
  layout: true as const,
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease, delay: Math.min(i, 8) * 0.04 } },
  exit: { opacity: 0, x: -24, transition: { duration: 0.2 } },
});

/* ---------- Toasts ---------- */

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className="toast"
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={spring}
          >
            {t.texto}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Mini gráfico que se "dibuja" ---------- */

export function Sparkline({ valores, tono }: { valores: (number | null)[]; tono: string }) {
  const pts = valores
    .map((v, i) => ({ v, i }))
    .filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return <div className="spark spark-vacio" />;
  const w = 120;
  const h = 36;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const rango = max - min || 1;
  const n = valores.length - 1 || 1;
  const xy = pts.map((p) => [(p.i / n) * w, h - 4 - ((p.v - min) / rango) * (h - 8)] as const);
  const d = xy.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="spark" style={{ color: tono }} aria-hidden>
      <motion.path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease }}
      />
      <motion.circle
        cx={lx}
        cy={ly}
        r={3}
        fill="currentColor"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.8, ...spring }}
      />
    </svg>
  );
}
