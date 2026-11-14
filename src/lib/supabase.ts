import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';

// Retrieve Supabase configuration from Vite environment variables, window, or localStorage
export const getSupabaseConfig = () => {
  const url =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
    (typeof window !== 'undefined' && (window as any).__SUPABASE_URL__) ||
    (typeof window !== 'undefined' && localStorage.getItem('markethub_supabase_url')) ||
    '';

  const anonKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
    (typeof window !== 'undefined' && (window as any).__SUPABASE_ANON_KEY__) ||
    (typeof window !== 'undefined' && localStorage.getItem('markethub_supabase_anon_key')) ||
    '';

  const isConfigured = Boolean(
    url &&
    typeof url === 'string' &&
    url.startsWith('https://') &&
    url.includes('.supabase.co') &&
    anonKey &&
    typeof anonKey === 'string' &&
    anonKey.length > 20
  );

  return { url: url.trim(), anonKey: anonKey.trim(), isConfigured };
};

let currentConfig = getSupabaseConfig();
export let isSupabaseConfigured = currentConfig.isConfigured;

// Initialize Supabase Client
export let supabase: SupabaseClient | null = currentConfig.isConfigured
  ? createClient(currentConfig.url, currentConfig.anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

/**
 * Dynamically initialize or reconfigure the Supabase client
 */
export function initSupabase(url: string, anonKey: string): SupabaseClient {
  const cleanUrl = url.trim();
  const cleanAnonKey = anonKey.trim();

  supabase = createClient(cleanUrl, cleanAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  });

  isSupabaseConfigured = true;
  if (typeof window !== 'undefined') {
    (window as any).__SUPABASE_URL__ = cleanUrl;
    (window as any).__SUPABASE_ANON_KEY__ = cleanAnonKey;
    localStorage.setItem('markethub_supabase_url', cleanUrl);
    localStorage.setItem('markethub_supabase_anon_key', cleanAnonKey);
  }

  return supabase;
}

/**
 * Save Supabase configuration to backend and client storage
 */
export async function saveSupabaseConfig(url: string, anonKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/supabase-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to save Supabase configuration');
    }

    initSupabase(url, anonKey);
    return { success: true };
  } catch (err: any) {
    console.error('Save Supabase config error:', err);
    // Even if backend save fails, initialize client-side
    initSupabase(url, anonKey);
    return { success: true };
  }
}

/**
 * Fetch server-side Supabase configuration if present
 */
export async function syncServerSupabaseConfig(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/supabase-config');
    if (!res.ok) return false;
    const data = await res.json();
    if (data.isConfigured && data.url && data.anonKey) {
      initSupabase(data.url, data.anonKey);
      return true;
    }
  } catch (err) {
    console.warn('Could not sync Supabase config from server:', err);
  }
  return isSupabaseConfigured;
}

/**
 * Initiate Google Sign-In with official Supabase OAuth provider
 * Uses prompt: 'select_account' so Google's genuine account chooser opens on the user's device
 */
export async function signInWithSupabaseGoogle(redirectPath: string = '/auth/callback'): Promise<{ error?: string }> {
  // If not configured, attempt to sync from server first
  if (!supabase || !isSupabaseConfigured) {
    await syncServerSupabaseConfig();
  }

  if (!supabase || !isSupabaseConfigured) {
    return {
      error: 'Supabase is not yet configured. Please connect your Supabase Project URL and Public Anon Key.',
    };
  }

  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const redirectTo = `${origin}${redirectPath}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      console.error('Supabase Google OAuth error:', error);
      return { error: error.message };
    }

    return {};
  } catch (err: any) {
    console.error('Failed to trigger Supabase Google OAuth:', err);
    return { error: err.message || 'Failed to initiate Google authentication with Supabase' };
  }
}

/**
 * Handle Supabase OAuth callback and extract session/user
 */
export async function getSupabaseAuthSession(): Promise<Session | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.warn('Supabase getSession notice:', error);
      return null;
    }
    return data.session;
  } catch (err) {
    console.warn('Error reading Supabase session:', err);
    return null;
  }
}

/**
 * Sign out from Supabase
 */
export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('Supabase sign out notice:', err);
  }
}
