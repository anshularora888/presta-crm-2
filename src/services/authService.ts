import { supabase } from '../lib/supabase';
import type { AppUser, UserRole } from '../types';

interface ProfileRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

// Fetch the profile (name + role) for a given auth user id.
async function fetchProfile(userId: string, fallbackEmail: string): Promise<AppUser> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) throw error;
  const p = data as ProfileRow;
  return { id: p.id, name: p.name, email: p.email || fallbackEmail, role: p.role };
}

export const authService = {
  // Sign in with email + password. Returns the app user (with role) or null.
  async login(email: string, password: string): Promise<AppUser | null> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;
    return fetchProfile(data.user.id, data.user.email ?? email);
  },

  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },

  // Restore the current session on app load (returns user or null).
  async getCurrentUser(): Promise<AppUser | null> {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session?.user) return null;
    try {
      return await fetchProfile(session.user.id, session.user.email ?? '');
    } catch {
      return null;
    }
  },

  // Subscribe to auth changes (e.g. token refresh, sign-out in another tab).
  onAuthStateChange(callback: (user: AppUser | null) => void) {
    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        try {
          callback(await fetchProfile(session.user.id, session.user.email ?? ''));
        } catch {
          callback(null);
        }
      } else {
        callback(null);
      }
    });
    return data.subscription;
  },
};
