// Chain Reaction runtime config. The publishable key is public by design (RLS + RPCs guard the data).
// online: true uses the server-authoritative game; add ?demo=1 to any URL for the offline demo.
window.CHAIN_CONFIG = {
  supabaseUrl: 'https://nvtunkkjpqyxnwqrncgd.supabase.co',
  supabaseAnonKey: 'sb_publishable_Pkmm5bgk7cpiRJUcX2kqHQ_FFwZc6v1',
  online: true,
};
