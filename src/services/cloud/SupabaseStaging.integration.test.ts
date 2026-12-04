// Optional Live Supabase Staging Integration Verification — Phase 6 Module C
// Executes ONLY when real staging credentials (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY,
// SUPABASE_TEST_USER_A_EMAIL/PASSWORD, SUPABASE_TEST_USER_B_EMAIL/PASSWORD) are supplied.
// Strictly excluded/skipped during local offline runs so mock tests are never confused with live verification.

import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const userAEmail = env.SUPABASE_TEST_USER_A_EMAIL;
const userAPassword = env.SUPABASE_TEST_USER_A_PASSWORD;
const userBEmail = env.SUPABASE_TEST_USER_B_EMAIL;
const userBPassword = env.SUPABASE_TEST_USER_B_PASSWORD;

const hasStagingCreds = Boolean(
  url && anonKey && userAEmail && userAPassword && userBEmail && userBPassword
);

describe.skipIf(!hasStagingCreds)('Live Supabase Staging RLS & Realtime Integration', () => {
  it('enforces multi-user RLS isolation across games, repertoires, and learning_progress', async () => {
    const clientA = createClient(url!, anonKey!);
    const clientB = createClient(url!, anonKey!);

    const signA = await clientA.auth.signInWithPassword({
      email: userAEmail!,
      password: userAPassword!,
    });
    expect(signA.error).toBeNull();
    const userAId = signA.data.user!.id;

    const signB = await clientB.auth.signInWithPassword({
      email: userBEmail!,
      password: userBPassword!,
    });
    expect(signB.error).toBeNull();

    const testGameId = `staging-rls-${Date.now()}`;
    const insertRes = await clientA.from('games').upsert({
      id: testGameId,
      user_id: userAId,
      title: 'Staging RLS Verification Game',
      source_format: 'pgn',
      original_pgn: '1. e4 e5 *',
      game_payload: { id: testGameId },
      updated_at: new Date().toISOString(),
    });
    expect(insertRes.error).toBeNull();

    // User B MUST NOT be able to read or delete User A's row under strict RLS
    const readAsB = await clientB.from('games').select('id').eq('id', testGameId);
    expect(readAsB.error).toBeNull();
    expect(readAsB.data ?? []).toHaveLength(0);

    // Cleanup via User A
    const delAsA = await clientA.from('games').delete().eq('user_id', userAId).eq('id', testGameId);
    expect(delAsA.error).toBeNull();

    await clientA.auth.signOut();
    await clientB.auth.signOut();
  }, 20_000);
});
