/**
 * Centralized default portfolio content & CMS fallback schema.
 * Used as instant fallback before/without Supabase records in public-cms.js & config.js.
 *
 * @typedef {Object} PortfolioSettings
 * @property {boolean} available_for_projects
 * @property {string} availability_text
 * @property {string} email
 * @property {string} location
 * @property {string} github_url
 * @property {string} linkedin_url
 * @property {string} instagram_url
 * @property {string} resume_url
 *
 * @typedef {Object} PortfolioProject
 * @property {string} id
 * @property {string} slug
 * @property {string} title
 * @property {string} summary
 * @property {string} description
 * @property {string} category
 * @property {number} year
 * @property {string} role
 * @property {string[]} tags
 * @property {string} live_url
 * @property {string} repo_url
 * @property {string} cover_image_url
 * @property {string[]} gallery
 * @property {boolean} is_published
 * @property {number} sort_order
 */
(() => {
  window.PORTFOLIO_DEFAULTS = Object.freeze({
    settings: {
      available_for_projects: true,
      availability_text: 'Available for projects',
      email: 'kelvinjulian.dev@gmail.com',
      location: 'Bandung, Indonesia',
      github_url: 'https://github.com/kelvinjulian',
      linkedin_url: '',
      instagram_url: '',
      resume_url: '',
    },
    services: [
      {
        index: '01',
        theme: 'amber',
        title: 'Web development',
        description: 'Fast, responsive platforms and web apps built to convert.',
        stack: ['Next.js', 'React', 'TypeScript'],
      },
      {
        index: '02',
        theme: 'emerald',
        title: 'Mobile applications',
        description: 'Fluid, offline-ready mobile apps for everyday tasks.',
        stack: ['Flutter', 'React Native', 'Swift'],
      },
      {
        index: '03',
        theme: 'cyan',
        title: 'Business systems',
        description: 'Custom dashboards, APIs, and scalable data pipelines.',
        stack: ['Node.js', 'PostgreSQL', 'Supabase'],
      },
      {
        index: '04',
        theme: 'coral',
        title: 'Interface implementation',
        description: 'Motion-crafted UI engineering with tactile feedback.',
        stack: ['Motion', 'Canvas', 'Design Systems'],
      },
    ],
    techStack: [
      { name: 'Next.js', category: 'frontend' },
      { name: 'TypeScript', category: 'frontend' },
      { name: 'Tailwind CSS', category: 'frontend' },
      { name: 'SEO', category: 'frontend' },
      { name: 'PostgreSQL', category: 'backend' },
      { name: 'Prisma', category: 'backend' },
      { name: 'Flutter', category: 'mobile' },
      { name: 'Firebase', category: 'backend' },
      { name: 'GetX', category: 'mobile' },
      { name: 'REST API', category: 'backend' },
      { name: 'PWA', category: 'tools' },
      { name: 'IndexedDB', category: 'backend' },
      { name: 'Google OAuth', category: 'tools' },
      { name: 'HTML', category: 'frontend' },
      { name: 'CSS', category: 'frontend' },
      { name: 'JavaScript', category: 'frontend' },
      { name: 'Dart', category: 'mobile' },
      { name: 'SQL', category: 'backend' },
    ],
    projects: [
      {
        id: 'fallback-arga-tani',
        slug: 'arga-tani-mandiri',
        title: 'Arga Tani Mandiri',
        summary: 'A digital home for an agricultural brand - connecting company identity, educational content, and product discovery in one clear experience.',
        description: 'A digital home for an agricultural brand - connecting company identity, educational content, and product discovery in one clear experience.',
        category: 'Company profile',
        year: 2026,
        role: '',
        tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'SEO'],
        live_url: '',
        repo_url: '',
        cover_image_url: '',
        gallery: [],
        is_published: true,
        sort_order: 0,
      },
      {
        id: 'fallback-aquatic-meet',
        slug: 'aquatic-meet',
        title: 'Aquatic Meet',
        summary: 'A competition management experience for swimming events - bringing schedules, participants, live races, and results into one place.',
        description: 'A competition management experience for swimming events - bringing schedules, participants, live races, and results into one place.',
        category: 'Event platform',
        year: 2026,
        role: '',
        tags: ['Next.js', 'PostgreSQL', 'Prisma', 'Tailwind CSS'],
        live_url: '',
        repo_url: '',
        cover_image_url: '',
        gallery: [],
        is_published: true,
        sort_order: 1,
      },
      {
        id: 'fallback-luarsekolah-lms',
        slug: 'luarsekolah-lms',
        title: 'Luarsekolah LMS',
        summary: 'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.',
        description: 'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.',
        category: 'Learning platform',
        year: 2025,
        role: '',
        tags: ['Flutter', 'Firebase', 'GetX', 'REST API'],
        live_url: '',
        repo_url: '',
        cover_image_url: '',
        gallery: [],
        is_published: true,
        sort_order: 2,
      },
      {
        id: 'fallback-myfinance',
        slug: 'myfinance',
        title: 'MyFinance',
        summary: 'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.',
        description: 'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.',
        category: 'Finance PWA',
        year: 2025,
        role: '',
        tags: ['PWA', 'IndexedDB', 'Google OAuth', 'Next.js'],
        live_url: '',
        repo_url: '',
        cover_image_url: '',
        gallery: [],
        is_published: true,
        sort_order: 3,
      },
    ],
  });
})();
