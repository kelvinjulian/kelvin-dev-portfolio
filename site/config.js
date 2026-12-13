// Public Supabase browser settings. The anon key is designed to be public;
// protect data with the row-level policies in supabase/schema.sql.
window.SUPABASE_URL = '';
window.SUPABASE_ANON_KEY = '';

window.CONFIG = window.CONFIG || { email: '' };
window.CONFIG.techStack = window.CONFIG.techStack || (window.PORTFOLIO_DEFAULTS?.techStack ? [...window.PORTFOLIO_DEFAULTS.techStack] : []);
window.CONFIG.projectAssets = window.CONFIG.projectAssets || {};


