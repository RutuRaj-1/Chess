// AuthService — Phase 5 Module C
// Optional Supabase Auth adapter. Never stores passwords manually or exposes service-role keys.
// Gracefully disables authentication controls when Supabase environment variables are absent.

import { AuthUserSession } from '../../types/cloud';
import { getCloudConfig, getSupabaseClient } from './SupabaseClient';

export interface AuthActionResult {
  success: boolean;
  user?: AuthUserSession | null;
  error?: string;
}

export interface IAuthBackend {
  getSession(): Promise<AuthUserSession | null>;
  signUp(email: string, password: string, displayName?: string): Promise<AuthActionResult>;
  signIn(email: string, password: string): Promise<AuthActionResult>;
  signOut(): Promise<AuthActionResult>;
  resetPassword(email: string): Promise<AuthActionResult>;
}

class SupabaseAuthBackend implements IAuthBackend {
  public async getSession(): Promise<AuthUserSession | null> {
    const client = await getSupabaseClient();
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user) return null;
    const u = data.session.user;
    return {
      userId: u.id,
      email: u.email ?? '',
      displayName: (u.user_metadata?.display_name as string | undefined) ?? undefined,
      lastSignInAt: u.last_sign_in_at,
    };
  }

  public async signUp(email: string, password: string, displayName?: string): Promise<AuthActionResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { success: false, error: 'Cloud authentication is not configured.' };
    }
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: displayName ? { data: { display_name: displayName } } : undefined,
    });
    if (error) return { success: false, error: error.message };
    if (!data.user) {
      return { success: true, user: null };
    }
    return {
      success: true,
      user: {
        userId: data.user.id,
        email: data.user.email ?? email,
        displayName,
      },
    };
  }

  public async signIn(email: string, password: string): Promise<AuthActionResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { success: false, error: 'Cloud authentication is not configured.' };
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };
    if (!data.user) return { success: false, error: 'No user session returned.' };
    return {
      success: true,
      user: {
        userId: data.user.id,
        email: data.user.email ?? email,
        displayName: data.user.user_metadata?.display_name as string | undefined,
        lastSignInAt: data.user.last_sign_in_at,
      },
    };
  }

  public async signOut(): Promise<AuthActionResult> {
    const client = await getSupabaseClient();
    if (!client) return { success: true, user: null };
    const { error } = await client.auth.signOut();
    if (error) return { success: false, error: error.message };
    return { success: true, user: null };
  }

  public async resetPassword(email: string): Promise<AuthActionResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { success: false, error: 'Cloud authentication is not configured.' };
    }
    const { error } = await client.auth.resetPasswordForEmail(email);
    if (error) return { success: false, error: error.message };
    return { success: true };
  }
}

export class AuthService {
  private backend: IAuthBackend;
  private currentUser: AuthUserSession | null = null;
  private listeners: Set<(user: AuthUserSession | null) => void> = new Set();

  constructor(backend?: IAuthBackend) {
    this.backend = backend ?? new SupabaseAuthBackend();
  }

  public isConfigured(): boolean {
    if (this.backend instanceof SupabaseAuthBackend) {
      return getCloudConfig().isConfigured;
    }
    return true;
  }

  public getCurrentUser(): AuthUserSession | null {
    return this.currentUser;
  }

  public subscribe(fn: (user: AuthUserSession | null) => void): () => void {
    this.listeners.add(fn);
    fn(this.currentUser);
    return () => this.listeners.delete(fn);
  }

  private setUser(user: AuthUserSession | null): void {
    this.currentUser = user;
    this.listeners.forEach((fn) => fn(user));
  }

  public async restoreSession(): Promise<AuthUserSession | null> {
    try {
      const session = await this.backend.getSession();
      this.setUser(session);
      return session;
    } catch {
      this.setUser(null);
      return null;
    }
  }

  public async signUp(email: string, password: string, displayName?: string): Promise<AuthActionResult> {
    const res = await this.backend.signUp(email, password, displayName);
    if (res.success && res.user) this.setUser(res.user);
    return res;
  }

  public async signIn(email: string, password: string): Promise<AuthActionResult> {
    const res = await this.backend.signIn(email, password);
    if (res.success && res.user) this.setUser(res.user);
    return res;
  }

  public async signOut(): Promise<AuthActionResult> {
    const res = await this.backend.signOut();
    if (res.success) this.setUser(null);
    return res;
  }

  public async resetPassword(email: string): Promise<AuthActionResult> {
    return this.backend.resetPassword(email);
  }
}

export const authService = new AuthService();
