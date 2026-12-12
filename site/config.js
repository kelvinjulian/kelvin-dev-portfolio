// Public Supabase browser settings. The anon key is designed to be public;
// protect data with the row-level policies in supabase/schema.sql.
window.SUPABASE_URL = '';
window.SUPABASE_ANON_KEY = '';

window.CONFIG = window.CONFIG || { email: '' };
window.CONFIG.techStack = window.CONFIG.techStack || [
  { name: 'Next.js', category: 'frontend' }, { name: 'TypeScript', category: 'frontend' },
  { name: 'Tailwind CSS', category: 'frontend' }, { name: 'SEO', category: 'frontend' },
  { name: 'PostgreSQL', category: 'backend' }, { name: 'Prisma', category: 'backend' },
  { name: 'Flutter', category: 'mobile' }, { name: 'Firebase', category: 'backend' },
  { name: 'GetX', category: 'mobile' }, { name: 'REST API', category: 'backend' },
  { name: 'PWA', category: 'tools' }, { name: 'IndexedDB', category: 'backend' },
  { name: 'Google OAuth', category: 'tools' }, { name: 'HTML', category: 'frontend' },
  { name: 'CSS', category: 'frontend' }, { name: 'JavaScript', category: 'frontend' },
  { name: 'Dart', category: 'mobile' }, { name: 'SQL', category: 'backend' }
];
window.CONFIG.projectAssets = window.CONFIG.projectAssets || {};


