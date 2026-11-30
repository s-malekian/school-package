// =====================================================================
// Samane Cloud Hub v2 — GitHub Pages Public Configuration
// SAFE FOR PUBLIC GITHUB REPO (Contains ONLY public URL & anon key)
// Never put VAULT_MASTER_KEY or SERVICE_ROLE_KEY in this file!
// =====================================================================
window.SAMANE_CLOUD_CONFIG = {
  // 1. Your Supabase Project URL (Project Settings -> API -> Project URL)
  SUPABASE_URL: "https://ichnladwgduarmncifhw.supabase.co/rest/v1/",

  // 2. Your Supabase Anon Public Key (Project Settings -> API -> anon public)
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljaG5sYWR3Z2R1YXJtbmNpZmh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMDg2NjcsImV4cCI6MjExMTU4NDY2N30.EXvjrg3hGpoN5Dfo3Kr6Ng4pADNV6H-_8a3VSJClgto",

  // 3. Deployed Edge Function name (default: vault-api)
  FUNCTION_NAME: "vault-api"
};
