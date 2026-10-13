import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api } from './api';
import { supabase } from './supabase';
import type { Cambio, Cuenta, Pendiente, Semana } from './types';

export interface Datos {
  cuentas: Cuenta[];
  cambios: Cambio[];
  semanas: Semana[];
  pendientes: Pendiente[];
}
export type Col = keyof Datos;
export type Item<C extends Col> = Datos[C][number];

interface Toast {
  id: number;
  texto: string;
}

interface Store extends Datos {
  /** undefined = comprobando, null = sin sesión */
  sesion: Session | null | undefined;
  salir: () => Promise<void>;
  cargando: boolean;
  error: string | null;
  recargar: () => Promise<void>;
  crear: <C extends Col>(col: C, data: Omit<Item<C>, 'id'>) => Promise<Item<C> | null>;
  editar: <C extends Col>(col: C, id: number, data: Partial<Item<C>>) => Promise<void>;
  borrar: (col: Col, id: number) => Promise<void>;
  toasts: Toast[];
  avisar: (texto: string) => void;
}

const vacio: Datos = { cuentas: [], cambios: [], semanas: [], pendientes: [] };
const StoreCtx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(vacio);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const salir = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const avisar = useCallback((texto: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, texto }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [cuentas, cambios, semanas, pendientes] = await Promise.all([
        api.list<Cuenta>('cuentas'),
        api.list<Cambio>('cambios'),
        api.list<Semana>('semanas'),
        api.list<Pendiente>('pendientes'),
      ]);
      setDatos({ cuentas, cambios, semanas, pendientes });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCargando(false);
    }
  }, []);

  // carga los datos al iniciar sesión; los limpia al salir
  const usuario = sesion?.user.id;
  useEffect(() => {
    if (sesion === undefined) return;
    if (usuario) void recargar();
    else {
      setDatos(vacio);
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario, sesion === undefined, recargar]);

  const crear = useCallback(
    async <C extends Col,>(col: C, data: Omit<Item<C>, 'id'>) => {
      try {
        const nuevo = await api.create<Item<C>>(col, data);
        setDatos((d) => ({ ...d, [col]: [...d[col], nuevo] }) as Datos);
        return nuevo;
      } catch {
        avisar('No se pudo guardar. Revisa tu conexión.');
        return null;
      }
    },
    [avisar],
  );

  const editar = useCallback(
    async <C extends Col,>(col: C, id: number, data: Partial<Item<C>>) => {
      // actualización optimista: la UI responde al instante
      setDatos(
        (d) =>
          ({
            ...d,
            [col]: (d[col] as Item<C>[]).map((x) => (x.id === id ? { ...x, ...data } : x)),
          }) as Datos,
      );
      try {
        await api.update(col, id, data);
      } catch {
        avisar('No se pudo guardar el cambio.');
        void recargar();
      }
    },
    [avisar, recargar],
  );

  const borrar = useCallback(
    async (col: Col, id: number) => {
      try {
        if (col === 'cuentas') {
          // primero lo que depende de la cuenta
          const deps: Col[] = ['cambios', 'semanas', 'pendientes'];
          await Promise.all(
            deps.flatMap((dc) =>
              (datos[dc] as { id: number; cuentaId: number }[])
                .filter((x) => x.cuentaId === id)
                .map((x) => api.remove(dc, x.id).catch(() => undefined)),
            ),
          );
          setDatos((d) => ({
            ...d,
            cambios: d.cambios.filter((x) => x.cuentaId !== id),
            semanas: d.semanas.filter((x) => x.cuentaId !== id),
            pendientes: d.pendientes.filter((x) => x.cuentaId !== id),
          }));
        }
        await api.remove(col, id);
        setDatos(
          (d) => ({ ...d, [col]: (d[col] as { id: number }[]).filter((x) => x.id !== id) }) as Datos,
        );
      } catch {
        avisar('No se pudo eliminar.');
      }
    },
    [datos, avisar],
  );

  return (
    <StoreCtx.Provider
      value={{ ...datos, sesion, salir, cargando, error, recargar, crear, editar, borrar, toasts, avisar }}
    >
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const s = useContext(StoreCtx);
  if (!s) throw new Error('useStore fuera de StoreProvider');
  return s;
}
