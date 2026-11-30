// Runtime configuration.
// online: false  → demo mode for everyone (questions in the browser, rarity estimated)
// online: 'test' → demo for everyone, except browsers that open the site with ?online=1
//                  (remembered; ?online=0 switches that browser back)
// online: true   → everyone plays the live Supabase game
// The publishable key is meant to be public: the database only allows the game's own functions.
window.RAREWAY_CONFIG = {
  supabaseUrl: 'https://nvtunkkjpqyxnwqrncgd.supabase.co',
  supabaseAnonKey: 'sb_publishable_Pkmm5bgk7cpiRJUcX2kqHQ_FFwZc6v1',
  online: 'test',
};
