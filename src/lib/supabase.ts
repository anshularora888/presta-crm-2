import { createClient } from '@supabase/supabase-js';

// Vite exposes only variables prefixed with VITE_ to the browser.
// These come from .env (copy .env.example -> .env and fill in real values).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly and early with an actionable message rather than producing
  // confusing runtime errors deep inside data calls.
  throw new Error(
    'Missing Supabase environment variables. Copy .env.example to .env and set ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (from your Supabase project ' +
      'settings -> API). Then restart the dev server.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,      // keep the user logged in across refreshes
    autoRefreshToken: true,    // refresh the access token automatically
    detectSessionInUrl: false, // we don't use magic-link / OAuth redirects
  },
});
