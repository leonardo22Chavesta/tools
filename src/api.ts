import { supabase } from './supabase';

type Resultado<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>;

async function ok<T>(consulta: Resultado<T>): Promise<T> {
  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return data as T;
}

export const api = {
  list: <T>(col: string) => ok<T[]>(supabase.from(col).select('*').order('id')),
  create: <T>(col: string, data: object) => ok<T>(supabase.from(col).insert(data).select().single()),
  update: (col: string, id: number, data: object) => ok(supabase.from(col).update(data).eq('id', id)),
  remove: (col: string, id: number) => ok(supabase.from(col).delete().eq('id', id)),
};
