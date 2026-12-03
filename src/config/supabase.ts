import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createContextClient, resolveEnv } from "@supabase/server/core";

// ==========================================
// 1. VALIDATE SUPABASE CONFIGURATION
// ==========================================

export function validateSupabaseConfig(): string {
  const { data, error } = resolveEnv();

  if (error || !data) {
    throw new Error(
      `Supabase configuration error: ${error?.message ?? "Unknown error"}`,
    );
  }

  const missingVariables: string[] = [];

  if (!data.publishableKeys.default) {
    missingVariables.push("SUPABASE_PUBLISHABLE_KEY");
  }

  if (!data.jwks) {
    missingVariables.push("SUPABASE_JWKS_URL");
  }

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing Supabase configuration: ${missingVariables.join(", ")}`,
    );
  }

  return data.url;
}

// ==========================================
// 2. CREATE AUTH CLIENT
// Used for Login
// ==========================================

export function createSupabaseAuthClient() {
  const supabaseUrl = process.env.SUPABASE_URL;

  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error("Missing Supabase URL or Publishable Key");
  }

  return createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

// ==========================================
// 3. CREATE USER-SCOPED SUPABASE CLIENT
// Used for authenticated API requests
// ==========================================

export function createSupabaseUserClient(
  token: string,
  keyName?: string | null,
) {
  return createContextClient({
    auth: {
      token,
      ...(keyName ? { keyName } : {}),
    },
  });
}
// Service-role client (bypasses RLS). Backend-only: NEVER expose it to the frontend.
// It holds no user session, so one shared instance is safe.
let adminClient: SupabaseClient | null = null;

export function createSupabaseAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;

  const supabaseUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error("Missing Supabase URL or Secret Key");
  }

  adminClient = createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  return adminClient;
}
