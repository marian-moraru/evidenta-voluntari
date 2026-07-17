import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// Server-side Supabase client using the service role key.
// All access is mediated through Next.js route handlers with a custom
// PIN-based session, so we bypass RLS with the service role here.
export function createAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables")
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
