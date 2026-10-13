// Crea (o actualiza) un usuario del equipo y le da acceso a la app.
// Uso: npm run usuario -- correo@ejemplo.com contraseña
// Usa la clave secreta de .env; se ejecuta solo en tu computadora.
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile?.('.env');
const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 6) {
  console.error('Uso: npm run usuario -- correo@ejemplo.com contraseña   (mínimo 6 caracteres)');
  process.exit(1);
}
const url = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env');
  process.exit(1);
}

const sb = createClient(url, secret, { auth: { persistSession: false } });
const correo = email.trim().toLowerCase();

const { error } = await sb.auth.admin.createUser({ email: correo, password, email_confirm: true });
if (error) {
  if (!/already|registered|exists/i.test(error.message)) throw error;
  // ya existe: actualiza la contraseña
  const { data, error: e2 } = await sb.auth.admin.listUsers({ perPage: 1000 });
  if (e2) throw e2;
  const u = data.users.find((x) => x.email === correo);
  if (!u) throw error;
  const { error: e3 } = await sb.auth.admin.updateUserById(u.id, { password });
  if (e3) throw e3;
  console.log(`Usuario existente: contraseña actualizada para ${correo}`);
} else {
  console.log(`Usuario creado: ${correo}`);
}

const { error: e4 } = await sb.from('miembros').upsert({ email: correo });
if (e4) throw e4;
console.log('Acceso a la Bitácora concedido.');
