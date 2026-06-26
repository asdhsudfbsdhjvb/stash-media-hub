import { createClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export function createSupabaseClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

let supabaseInstance: ReturnType<typeof createSupabaseClient> | null = null;

export function getSupabase() {
  if (typeof window === "undefined") {
    return createSupabaseClient();
  }
  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient();
  }
  return supabaseInstance;
}
