// SupabaseClient — Phase 5 Module C
// Lazily loads @supabase/supabase-js ONLY when public VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY exist.
// Zero network requests or crashes in local-only mode. Never stores or exposes service-role keys.

import { CloudConfigState } from '../../types/cloud';

type DynamicSupabaseClient = import('@supabase/supabase-js').SupabaseClient;

let cachedClient: DynamicSupabaseClient | null = null;

export function getCloudConfig(): CloudConfigState {
  const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string | undefined> }).env) || {};
  const url = metaEnv.VITE_SUPABASE_URL?.trim() || '';
  const anonKey = metaEnv.VITE_SUPABASE_ANON_KEY?.trim() || '';

  if (!url || !anonKey || url.includes('your-project-id') || anonKey.includes('your-public-anon-key')) {
    return {
      isConfigured: false,
      supabaseUrl: null,
      reasonIfDisabled:
        'Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured. Running in local-first mode.',
    };
  }

  return {
    isConfigured: true,
    supabaseUrl: url,
  };
}

export async function getSupabaseClient(): Promise<DynamicSupabaseClient | null> {
  const cfg = getCloudConfig();
  if (!cfg.isConfigured || !cfg.supabaseUrl) return null;
  if (cachedClient) return cachedClient;

  const metaEnv = (import.meta as unknown as { env: Record<string, string> }).env;
  const { createClient } = await import('@supabase/supabase-js');
  cachedClient = createClient(cfg.supabaseUrl, metaEnv.VITE_SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cachedClient;
}

export function resetCachedSupabaseClient(): void {
  cachedClient = null;
}
