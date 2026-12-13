(() => {
  const CACHE_KEY = 'kelvin-portfolio-cms-v1';
  const list = document.querySelector('.project-list');
  if (!list) return;

  const text = (element, value) => { if (element) element.textContent = value ?? ''; };
  const httpsUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const emailValue = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '') ? value : '';
  const element = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const arrowIcon = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon-arrow icon-arrow-ne');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M4 12 12 4M5 4h7v7');
    svg.append(path);
    return svg;
  };
  const setVisitLabel = (link, label) => {
    const arrow = link.querySelector('b') || element('b');
    arrow.replaceChildren(arrowIcon());
    link.replaceChildren(document.createTextNode(`${label} `), arrow);
  };
  const updateSettings = settings => {
    if (!settings) return;
    const availability = document.querySelector('[data-site-availability]');
    if (availability) {
      const label = availability.querySelector('span');
      text(label, settings.availability_text || (settings.available_for_projects ? 'Available for projects' : 'Not available for projects'));
      availability.classList.toggle('is-unavailable', !settings.available_for_projects);
    }

    const email = emailValue(settings.email);
    if (email) { window.CONFIG = { ...(window.CONFIG || {}), email }; }
    document.querySelectorAll('[data-site-email]').forEach(contact => {
      if (!email) return;
      contact.hidden = false;
      contact.classList.remove('is-placeholder');
      contact.href = `mailto:${email}`;
      const label = contact.querySelector('[data-footer-email]');
      if (label) text(label, email);
      else if (contact.firstChild?.nodeType === Node.TEXT_NODE) contact.firstChild.textContent = email + ' ';
    });
    const location = document.querySelector('.hero-footer > div:first-child b');
    if (location && typeof settings.location === 'string') text(location, settings.location);
    const aboutLocation = document.querySelector('.about-facts span:first-child b');
    if (aboutLocation && typeof settings.location === 'string') text(aboutLocation, settings.location);
    const footerLocation = document.querySelector('.footer-location > p');
    if (footerLocation && typeof settings.location === 'string') text(footerLocation, settings.location);
    const footerAvailability = document.querySelector('.footer-status [data-site-availability]');
    if (footerAvailability) text(footerAvailability, settings.availability_text || (settings.available_for_projects ? 'Available for projects' : 'Not available for projects'));
    document.querySelector('.footer-status')?.classList.toggle('is-unavailable', !settings.available_for_projects);

    const socialUrls = {
      github: httpsUrl(settings.github_url),
      linkedin: httpsUrl(settings.linkedin_url),
      instagram: httpsUrl(settings.instagram_url),
      resume: httpsUrl(settings.resume_url),
      email: email ? `mailto:${email}` : ''
    };
    document.querySelectorAll('[data-social]').forEach(link => {
      const href = socialUrls[link.dataset.social] || '';
      if (!href) return;
      link.href = href;
      link.hidden = false;
      const label = link.querySelector('[data-social-label]');
      if (label && link.dataset.social === 'linkedin') text(label, 'LinkedIn');
      if (label && link.dataset.social === 'instagram') text(label, 'Instagram');
      if (label && link.dataset.social === 'resume') text(label, 'Resume / CV');
    });
  };

  const getDataUrl = project => httpsUrl(project.cover_image_url);
  const updateCard = (card, project, index, total) => {
    card.dataset.slug = project.slug || '';
    card.dataset.project = String(index + 1).padStart(2, '0');
    const meta = card.querySelectorAll('.project-meta span');
    text(meta[0], `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`);
    text(meta[1], [project.year, project.category?.toUpperCase(), project.role].filter(Boolean).join(' · '));
    text(card.querySelector('.project-title-row h3'), project.title);
    text(card.querySelector('.project-type'), project.category);
    text(card.querySelector('.project-info > p'), project.summary || project.description);

    const tagList = card.querySelector('.tag-list');
    if (tagList) {
      tagList.replaceChildren();
      (Array.isArray(project.tags) ? project.tags : []).forEach(tag => tagList.append(element('span', '', tag)));
    }
    const visual = card.querySelector('.project-visual');
    const live = httpsUrl(project.live_url);
    const repository = httpsUrl(project.repo_url);
    if (visual) {
      visual.href = live || '#contact';
      visual.setAttribute('aria-label', `${project.title || 'Project'} project preview`);
      const oldCover = visual.querySelector('.cms-cover-image');
      const coverUrl = getDataUrl(project);
      if (oldCover) oldCover.remove();
      if (coverUrl) {
        const image = element('img', 'cms-cover-image');
        image.src = coverUrl;
        image.alt = `${project.title || 'Project'} preview`;
        image.loading = 'lazy';
        image.decoding = 'async';
        visual.append(image);
      }
    }
    const visit = card.querySelector('.project-visit');
    if (visit) {
      visit.href = live || repository || '#contact';
      visit.target = live || repository ? '_blank' : '';
      visit.rel = live || repository ? 'noreferrer' : '';
      setVisitLabel(visit, live ? 'EXPLORE PROJECT' : repository ? 'VIEW SOURCE' : 'EXPLORE PROJECT');
    }
    let repoLink = card.querySelector('.cms-repo-link');
    if (repository && live) {
      if (!repoLink) {
        repoLink = element('a', 'project-visit cms-repo-link', 'VIEW SOURCE');
        card.querySelector('.project-info')?.append(repoLink);
      }
      repoLink.href = repository;
      repoLink.target = '_blank';
      repoLink.rel = 'noreferrer';
    } else repoLink?.remove();
  };

  const createCard = (project, index, total) => {
    const card = element('article', `project reveal-project${index % 2 ? ' project-reverse' : ''}`);
    card.dataset.slug = project.slug || '';
    card.dataset.project = String(index + 1).padStart(2, '0');

    const visual = element('a', 'project-visual cms-project-visual');
    visual.href = httpsUrl(project.live_url) || '#contact';
    visual.setAttribute('aria-label', `${project.title || 'Project'} project preview`);
    const coverUrl = getDataUrl(project);
    if (coverUrl) {
      const image = element('img', 'cms-cover-image');
      image.src = coverUrl;
      image.alt = `${project.title || 'Project'} preview`;
      image.loading = 'lazy';
      image.decoding = 'async';
      visual.append(image);
    } else {
      const art = element('div', 'cms-project-art');
      art.append(element('span', '', (project.category || 'SELECTED WORK').toUpperCase()));
      art.append(element('strong', '', project.title || 'Untitled project'));
      art.append(element('small', '', `${project.year || ''} · ${(project.tags || []).slice(0, 3).join(' / ')}`));
      visual.append(art);
    }

    const info = element('div', 'project-info');
    const meta = element('div', 'project-meta');
    meta.append(element('span', '', `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`));
    meta.append(element('span', '', [project.year, project.category?.toUpperCase(), project.role].filter(Boolean).join(' · ')));
    const titleRow = element('div', 'project-title-row');
    titleRow.append(element('h3', '', project.title || 'Untitled project'));
    titleRow.append(element('span', 'project-type', project.category || 'Project'));
    const summary = element('p', '', project.summary || project.description || '');
    const tags = element('div', 'tag-list');
    (Array.isArray(project.tags) ? project.tags : []).forEach(tag => tags.append(element('span', '', tag)));
    const visit = element('a', 'project-visit', httpsUrl(project.live_url) ? 'EXPLORE PROJECT' : httpsUrl(project.repo_url) ? 'VIEW SOURCE' : 'DISCUSS PROJECT');
    setVisitLabel(visit, httpsUrl(project.live_url) ? 'EXPLORE PROJECT' : httpsUrl(project.repo_url) ? 'VIEW SOURCE' : 'DISCUSS PROJECT');
    visit.href = httpsUrl(project.live_url) || httpsUrl(project.repo_url) || '#contact';
    if (visit.href.startsWith('https:')) { visit.target = '_blank'; visit.rel = 'noreferrer'; }
    info.append(meta, titleRow, summary, tags, visit);
    card.append(visual, info);
    return card;
  };

  const render = payload => {
    const projects = (Array.isArray(payload?.projects) ? payload.projects : [])
      .filter(project => project && project.is_published !== false)
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const settings = payload?.settings;
    updateSettings(settings);

    const originals = new Map([...list.querySelectorAll('.project[data-slug]')].map(card => [card.dataset.slug, card]));
    const cards = projects.map((project, index) => {
      const card = originals.get(project.slug) || createCard(project, index, projects.length);
      updateCard(card, project, index, projects.length);
      originals.delete(project.slug);
      return card;
    });
    list.replaceChildren(...cards);
    if (!cards.length) {
      const empty = element('p', 'cms-empty', 'Project details will be added here soon.');
      empty.setAttribute('role', 'status');
      list.append(empty);
    }
    window.observePortfolioContent?.(list);
    document.dispatchEvent(new CustomEvent('portfolio:projects-rendered'));
  };

  const readCache = () => {
    try {
      const value = localStorage.getItem(CACHE_KEY);
      return value ? JSON.parse(value) : null;
    } catch { return null; }
  };
  const saveCache = payload => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch { /* private browsing/quota */ }
  };
  const loadFallback = async () => {
    try {
      const response = await fetch('data/projects.fallback.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Fallback data is unavailable.');
      return await response.json();
    } catch {
      return window.PORTFOLIO_DEFAULTS
        ? { projects: window.PORTFOLIO_DEFAULTS.projects, settings: window.PORTFOLIO_DEFAULTS.settings }
        : null;
    }
  };

  const url = window.SUPABASE_URL || '';
  const anonKey = window.SUPABASE_ANON_KEY || '';
  const configured = Boolean(url && anonKey && window.supabase?.createClient);
  const cached = configured ? readCache() : null;
  if (cached) render(cached);

  loadFallback().then(async fallback => {
    if (!configured) { if (fallback) render(fallback); return; }
    try {
      const client = window.supabase.createClient(url, anonKey);
      const [projectResult, settingsResult] = await Promise.all([
        client.from('projects').select('*').eq('is_published', true).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('settings').select('*').eq('id', 1).maybeSingle()
      ]);
      if (projectResult.error) throw projectResult.error;
      if (settingsResult.error) throw settingsResult.error;
      const payload = { projects: projectResult.data || [], settings: settingsResult.data || fallback?.settings || null };
      render(payload);
      saveCache(payload);
    } catch {
      render(fallback);
    }
  });
})();


