// Configuración de Supabase.
// La "publishable/anon key" es pública por diseño: la seguridad la dan las políticas RLS.
// NUNCA pongas aquí la service_role key.
export const environment = {
  supabaseUrl: 'https://syhzkrwzppijnefdxfxi.supabase.co',
  supabaseAnonKey: '', // ← pega aquí la anon/publishable key para activar la sincronización
};
