// Crea las tablas en Supabase ejecutando supabase/schema.sql.
// Uso: npm run db:crear   (lee SUPABASE_DB_URL del archivo .env)
import { readFileSync } from 'node:fs';
import pg from 'pg';

process.loadEnvFile?.('.env');
const url = process.env.SUPABASE_DB_URL;
if (!url || url.includes('[YOUR-PASSWORD]')) {
  console.error('Falta SUPABASE_DB_URL en .env (con tu contraseña real en lugar de [YOUR-PASSWORD]).');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(readFileSync('supabase/schema.sql', 'utf8'));
  const { rows } = await client.query(`
    select table_name,
      (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text::int as filas
    from information_schema.tables
    where table_schema = 'public' and table_name in ('cuentas', 'cambios', 'semanas', 'pendientes')
    order by table_name`);
  console.log('Tablas listas:');
  for (const r of rows) console.log(`  ${r.table_name}: ${r.filas} filas`);
} finally {
  await client.end();
}
