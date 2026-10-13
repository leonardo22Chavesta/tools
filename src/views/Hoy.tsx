import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Coffee } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button, Vacio, ease, itemAnim, spring } from '../components/ui';
import { useStore } from '../store';
import type { Cambio, Cuenta } from '../types';
import {
  DIAS_CORTOS,
  cambiosDeLaSemana,
  diaSemana,
  fechaCorta,
  fechaLarga,
  hoyISO,
  ordenPendientes,
  semanaObjetivo,
  vencidos as calcVencidos,
} from '../utils';
import type { Vista } from '../App';
import { CambioModal, EvaluarModal } from './Bitacora';
import { PendienteItem, usePasarABitacora } from './Pendientes';
import { SemanaModal } from './Scorecard';

const saludo = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

/** Tira de la semana: qué cuenta toca cada día (reemplaza al cronograma) */
function Semana({ cuentas, hoy }: { cuentas: Cuenta[]; hoy: number }) {
  return (
    <div className="semana-strip">
      {DIAS_CORTOS.map((d, i) => {
        const delDia = cuentas.filter((c) => c.diaRevision === i);
        return (
          <motion.div
            key={i}
            className={`dia ${i === hoy ? 'hoy' : ''} ${i < hoy ? 'pasado' : ''}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.35, ease }}
          >
            {i === hoy && <motion.span layoutId="dia-hoy" className="dia-pill" transition={spring} />}
            <span className="dia-nombre">{d}</span>
            <span className="dia-cuentas">
              {delDia.length ? delDia.map((c) => c.nombre).join(', ') : '—'}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

function Paso({
  n,
  hecho,
  titulo,
  detalle,
  accion,
}: {
  n: number;
  hecho: boolean;
  titulo: string;
  detalle?: string;
  accion?: ReactNode;
}) {
  return (
    <li className={`paso ${hecho ? 'hecho' : ''}`}>
      <span className="paso-n">
        <AnimatePresence mode="wait" initial={false}>
          {hecho ? (
            <motion.span key="ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={spring}>
              <Check size={14} strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span key="n" initial={{ scale: 0 }} animate={{ scale: 1 }}>
              {n}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <div className="paso-txt">
        <span>{titulo}</span>
        {detalle && <small className="muted">{detalle}</small>}
      </div>
      {!hecho && accion}
    </li>
  );
}

export function Hoy({ irA }: { irA: (v: Vista) => void }) {
  const { cuentas, cambios, semanas, pendientes } = useStore();
  const hoy = hoyISO();
  const dia = diaSemana(hoy);
  const semObj = semanaObjetivo();

  const [cargarKpis, setCargarKpis] = useState<number | null>(null);
  const [nuevoCambio, setNuevoCambio] = useState<number | null>(null);
  const [evaluando, setEvaluando] = useState<Cambio | null>(null);
  const { pasar, modal } = usePasarABitacora();

  const porEvaluar = calcVencidos(cambios);
  const deHoy = cuentas.filter((c) => c.diaRevision === dia);
  const top = pendientes.filter((p) => !p.hecho).sort(ordenPendientes).slice(0, 3);

  const titular = deHoy.length
    ? `Hoy toca ${deHoy.map((c) => c.nombre).join(' y ')}.`
    : 'Hoy no hay revisión semanal.';
  const subtitular = porEvaluar.length
    ? `${porEvaluar.length} ${porEvaluar.length === 1 ? 'cambio espera' : 'cambios esperan'} tu evaluación.`
    : deHoy.length
      ? 'Sigue los pasos y listo.'
      : 'Buen día para avanzar un pendiente.';

  return (
    <div className="hoy">
      <motion.header
        className="hero"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <p className="eyebrow">
          {saludo()} · {fechaLarga(hoy)}
        </p>
        <h1>{titular}</h1>
        <p className="muted lead">{subtitular}</p>
      </motion.header>

      <Semana cuentas={cuentas} hoy={dia} />

      {deHoy.length > 0 && (
        <section className="seccion">
          <h2>Revisión semanal</h2>
          <div className="revisiones">
            {deHoy.map((c, i) => {
              const kpisListos = semanas.some((s) => s.cuentaId === c.id && s.semana === semObj);
              const venc = porEvaluar.filter((x) => x.cuentaId === c.id);
              const nuevos = cambiosDeLaSemana(cambios, c.id);
              const hechos = [kpisListos, venc.length === 0, nuevos > 0].filter(Boolean).length;
              return (
                <motion.div key={c.id} className="card revision" {...itemAnim(i)}>
                  <div className="revision-top">
                    <h3>{c.nombre}</h3>
                    <span className="muted small">{hechos}/3</span>
                  </div>
                  <div className="progreso">
                    <motion.span
                      initial={{ width: 0 }}
                      animate={{ width: `${(hechos / 3) * 100}%` }}
                      transition={{ duration: 0.6, ease }}
                    />
                  </div>
                  <ol className="pasos">
                    <Paso
                      n={1}
                      hecho={kpisListos}
                      titulo="Carga los KPIs de la semana pasada"
                      accion={
                        <Button variante="soft" className="btn-sm" onClick={() => setCargarKpis(c.id)}>
                          Cargar
                        </Button>
                      }
                    />
                    <Paso
                      n={2}
                      hecho={venc.length === 0}
                      titulo="Evalúa los cambios que ya cumplieron su plazo"
                      detalle={venc.length ? `${venc.length} por evaluar` : 'Nada pendiente'}
                      accion={
                        <Button variante="soft" className="btn-sm" onClick={() => setEvaluando(venc[0])}>
                          Evaluar
                        </Button>
                      }
                    />
                    <Paso
                      n={3}
                      hecho={nuevos > 0}
                      titulo="Decide hasta 3 cambios y anótalos"
                      detalle={nuevos ? `${nuevos}/3 esta semana` : 'Mira tus pendientes primero'}
                      accion={
                        <Button variante="soft" className="btn-sm" onClick={() => setNuevoCambio(c.id)}>
                          Registrar
                        </Button>
                      }
                    />
                  </ol>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {porEvaluar.length > 0 && (
        <section className="seccion">
          <h2>Por evaluar</h2>
          <ul className="lista">
            <AnimatePresence initial={false}>
              {porEvaluar.map((c, i) => (
                <motion.li key={c.id} className="card fila" {...itemAnim(i)}>
                  <div>
                    <h3>{c.que}</h3>
                    <p className="muted small">
                      {cuentas.find((x) => x.id === c.cuentaId)?.nombre} · {c.kpi}: {c.antes || '?'} → {c.meta || '?'} ·
                      desde el {fechaCorta(c.fecha)}
                    </p>
                  </div>
                  <Button className="btn-sm" onClick={() => setEvaluando(c)}>
                    Evaluar
                  </Button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      <section className="seccion">
        <div className="seccion-head">
          <h2>Lo siguiente</h2>
          {pendientes.some((p) => !p.hecho) && (
            <button className="link" onClick={() => irA('pendientes')}>
              Ver todos <ArrowRight size={14} />
            </button>
          )}
        </div>
        {top.length ? (
          <ul className="lista">
            <AnimatePresence initial={false}>
              {top.map((p, i) => (
                <PendienteItem key={p.id} p={p} i={i} onPasar={pasar} compacto />
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <Vacio
            icono={Coffee}
            titulo="Todo al día"
            texto="Cuando se te ocurra una mejora, anótala en Pendientes y aparecerá aquí."
          />
        )}
      </section>

      <SemanaModal
        abierto={cargarKpis != null}
        onCerrar={() => setCargarKpis(null)}
        cuentaId={cargarKpis ?? undefined}
      />
      <CambioModal
        abierto={nuevoCambio != null}
        onCerrar={() => setNuevoCambio(null)}
        inicial={nuevoCambio != null ? { cuentaId: nuevoCambio } : undefined}
      />
      <EvaluarModal cambio={evaluando} onCerrar={() => setEvaluando(null)} />
      {modal}
    </div>
  );
}
