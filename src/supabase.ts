import { createClient } from '@supabase/supabase-js';

// URL y clave publicable son públicas por diseño: pueden ir en el código.
// La seguridad la ponen el inicio de sesión y las políticas RLS (supabase/schema.sql).
export const supabase = createClient(
  'https://hzmaigdwdqtxkjbgfovt.supabase.co',
  'sb_publishable_fFR_65EIzvGa9MLgqi3r1A_E1gfS6IX',
);
