// =====================================================================
// Samane Cloud Hub v3 — GitHub Pages Public Configuration
// SAFE FOR PUBLIC GITHUB REPO (Contains ONLY public URL & anon key)
// Never put VAULT_MASTER_KEY or SERVICE_ROLE_KEY in this file!
// =====================================================================
window.SAMANE_CLOUD_CONFIG = {
  // 1. Your Supabase Project URL (e.g. https://xxxx.supabase.co — WITHOUT /rest/v1/)
  SUPABASE_URL: "https://YOUR-PROJECT-ID.supabase.co",

  // 2. Your Supabase Anon Public Key (Project Settings -> API -> anon public)
  SUPABASE_ANON_KEY: "YOUR-SUPABASE-ANON-KEY",

  // 3. Deployed Edge Function name (default: vault-api)
  FUNCTION_NAME: "vault-api"
};
