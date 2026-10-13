import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, BookOpen, Check, Copy, ListTodo, LogOut, Sparkles, Sun, Users, WifiOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, Field, Modal, Toasts, Vacio, ease, spring } from './components/ui';
import { useStore } from './store';
import { supabase } from './supabase';
import { resumenParaClaude } from './utils';
import { Bitacora } from './views/Bitacora';
import { Cuentas } from './views/Cuentas';
import { Hoy } from './views/Hoy';
import { Pendientes } from './views/Pendientes';
import { Scorecard } from './views/Scorecard';

export type Vista = 'hoy' | 'bitacora' | 'scorecard' | 'pendientes' | 'cuentas';

const NAV = [
  { id: 'hoy', label: 'Hoy', icono: Sun },
  { id: 'bitacora', label: 'Bitácora', icono: BookOpen },
  { id: 'scorecard', label: 'Scorecard', icono: BarChart3 },
  { id: 'pendientes', label: 'Pendientes', icono: ListTodo },
  { id: 'cuentas', label: 'Cuentas', icono: Users },
] as const;

/** Inicio de sesión con correo y contraseña (Supabase Auth) */
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setEnviando(false);
    if (error) setError('Correo o contraseña incorrectos.');
  };

  return (
    <motion.form
      className="card acceso"
      onSubmit={entrar}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease }}
    >
      <img src="/logo.png" alt="Busset Agency" className="acceso-logo" />
      <h1>Bitácora Ads</h1>
      <p className="muted">Inicia sesión para continuar.</p>
      <Field label="Correo">
        <input
          className="input"
          type="email"
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label="Contraseña">
        <input
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <AnimatePresence>
        {error && (
          <motion.p
            className="texto-warn small"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }}
            exit={{ opacity: 0 }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      <Button type="submit" disabled={!email.trim() || !password || enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </Button>
    </motion.form>
  );
}

function ResumenModal({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { cuentas, cambios, semanas, pendientes } = useStore();
  const [copiado, setCopiado] = useState(false);
  const texto = abierto ? resumenParaClaude(cuentas, cambios, semanas, pendientes) : '';

  const copiar = async () => {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Resumen para Claude"
      pie={
        <Button onClick={copiar}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={copiado ? 'ok' : 'copy'}
              className="row-inline"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
            >
              {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? 'Copiado' : 'Copiar'}
            </motion.span>
          </AnimatePresence>
        </Button>
      }
    >
      <p className="muted">
        Pégalo en cualquier chat o en las instrucciones de tu Proyecto. Claude tendrá tus KPIs, cambios y
        pendientes sin que tengas que explicar nada otra vez.
      </p>
      <textarea className="input resumen" readOnly value={texto} rows={14} />
    </Modal>
  );
}

export default function App() {
  const { sesion, salir, cargando, error, recargar } = useStore();
  const [vista, setVista] = useState<Vista>('hoy');
  const [resumen, setResumen] = useState(false);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <img src="/logo.png" alt="Busset Agency" />
          <span className="logo-sub">Bitácora Ads</span>
        </div>
        <nav className="nav">
          {NAV.map((n) => {
            const on = vista === n.id;
            return (
              <button
                key={n.id}
                className={`nav-item ${on ? 'on' : ''}`}
                onClick={() => setVista(n.id)}
                aria-current={on ? 'page' : undefined}
              >
                {on && <motion.span layoutId="nav-pill" className="nav-pill" transition={spring} />}
                <n.icono size={18} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>
        <Button variante="soft" className="sidebar-cta" onClick={() => setResumen(true)} disabled={!sesion}>
          <Sparkles size={16} /> Resumen para Claude
        </Button>
        {sesion && (
          <button className="salir" onClick={() => void salir()} title={sesion.user.email}>
            <LogOut size={15} /> Salir
          </button>
        )}
      </aside>

      <main className="main">
        {sesion && (
          <button className="fab-resumen" onClick={() => setResumen(true)} aria-label="Resumen para Claude">
            <Sparkles size={18} />
          </button>
        )}
        {sesion === null ? (
          <Login />
        ) : sesion === undefined || cargando ? (
          <div className="loader">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
        ) : error ? (
          <Vacio
            icono={WifiOff}
            titulo="No me pude conectar a la base de datos"
            texto={`Revisa tu conexión a internet y vuelve a intentar. Detalle: ${error}`}
            accion={<Button onClick={() => void recargar()}>Reintentar</Button>}
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={vista}
              className="vista"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease }}
            >
              {vista === 'hoy' && <Hoy irA={setVista} />}
              {vista === 'bitacora' && <Bitacora />}
              {vista === 'scorecard' && <Scorecard />}
              {vista === 'pendientes' && <Pendientes />}
              {vista === 'cuentas' && <Cuentas />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <ResumenModal abierto={resumen} onCerrar={() => setResumen(false)} />
      <Toasts />
    </div>
  );
}
