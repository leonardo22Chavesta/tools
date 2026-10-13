const BASE = '/api';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

export const api = {
  list: <T>(col: string) => req<T[]>(`/${col}`),
  create: <T>(col: string, data: unknown) =>
    req<T>(`/${col}`, { method: 'POST', body: JSON.stringify(data) }),
  update: <T>(col: string, id: number, data: unknown) =>
    req<T>(`/${col}/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (col: string, id: number) => req<unknown>(`/${col}/${id}`, { method: 'DELETE' }),
};
