'use client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/** Client Supabase du navigateur (clé publique « anon » ; la sécurité repose sur les règles RLS). */
export function sbBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return (client ||= createClient(url, key, { auth: { persistSession: true, storageKey: 'rnv-auth' } }));
}
