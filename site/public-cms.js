(() => {
  const CACHE_KEY = 'kelvin-portfolio-cms-v2';
  const list = document.querySelector('.project-list');
  if (!list) return;

  const text = (element, value) => { if (element && value !== undefined && value !== null) element.textContent = String(value); };
  const safeMediaUrl = value => {
    if (!value) return '';
    if (value.startsWith('./') || value.startsWith('/')) return value;
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const httpsUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const emailValue = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '') ? value : '';
  const gmailComposeUrl = value => {
    const clean = emailValue(value);
    return clean ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(clean)}` : '';
  };
  const whatsappDigits = value => String(value || '').replace(/\D/g, '');
  const whatsappUrl = value => {
    const digits = whatsappDigits(value);
    return digits.length >= 7 ? `https://wa.me/${digits}` : '';
  };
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
    const gmailHref = gmailComposeUrl(email);
    const waDigits = whatsappDigits(settings.whatsapp_number);
    const waHref = whatsappUrl(settings.whatsapp_number);
    if (email) { window.CONFIG = { ...(window.CONFIG || {}), email }; }
    if (waDigits) { window.CONFIG = { ...(window.CONFIG || {}), whatsappNumber: waDigits }; }
    document.querySelectorAll('[data-site-email]').forEach(contact => {
      if (!email || !gmailHref) return;
      contact.hidden = false;
      contact.classList.remove('is-placeholder');
      contact.href = gmailHref;
      contact.target = '_blank';
      contact.rel = 'noopener';
      contact.dataset.mailto = `mailto:${email}`;
      const label = contact.querySelector('[data-footer-email]');
      if (label) text(label, email);
    });
    document.querySelectorAll('[data-footer-email]').forEach(label => {
      if (email) text(label, email);
    });
    const emailCopyBtn = document.querySelector('[data-copy-contact="email"]');
    if (emailCopyBtn && email) emailCopyBtn.dataset.copyValue = email;

    const waCopyBtn = document.querySelector('[data-copy-contact="whatsapp"]');
    if (waCopyBtn) waCopyBtn.dataset.copyValue = waDigits ? `+${waDigits}` : '';
    document.querySelectorAll('[data-whatsapp-link]').forEach(link => {
      if (waHref) {
        link.href = waHref;
        link.target = '_blank';
        link.rel = 'noopener';
        link.hidden = false;
        const handle = link.querySelector('[data-whatsapp-handle]');
        if (handle) text(handle, `+${waDigits}`);
      } else {
        link.href = '#contact';
        link.removeAttribute('target');
        link.removeAttribute('rel');
      }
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

    const navStatusFace = document.querySelector('#site-nav .status-face--default');
    if (navStatusFace && settings.availability_text) {
      const arrow = navStatusFace.querySelector('b') || element('b', '', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      navStatusFace.replaceChildren(document.createTextNode(`${String(settings.availability_text).toUpperCase()} `), arrow);
    }

    const socialUrls = {
      github: httpsUrl(settings.github_url),
      instagram: httpsUrl(settings.instagram_url),
      whatsapp: waHref,
      email: gmailHref
    };
    const extractHandle = (rawUrl, fallback) => {
      try {
        const seg = new URL(rawUrl).pathname.split('/').filter(Boolean)[0];
        return seg ? `@${seg.replace(/^@/, '')}` : fallback;
      } catch {
        return fallback;
      }
    };

    document.querySelectorAll('[data-social]').forEach(link => {
      const key = link.dataset.social;
      const href = socialUrls[key] || '';
      const row = link.closest('[data-social-row]');
      if (!href) {
        if (key === 'instagram') {
          if (row) row.hidden = true;
          else link.hidden = true;
        }
        return;
      }
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.hidden = false;
      if (row) row.hidden = false;

      if (key === 'github') {
        const handle = extractHandle(href, href);
        const handleEl = link.querySelector('[data-github-handle]');
        if (handleEl) text(handleEl, handle);
        const copyBtn = row?.querySelector('[data-copy-contact="github"]');
        if (copyBtn) copyBtn.dataset.copyValue = handle;
      }
      if (key === 'instagram') {
        const handle = extractHandle(href, href);
        const handleEl = link.querySelector('[data-instagram-handle]');
        if (handleEl) text(handleEl, handle);
        const copyBtn = row?.querySelector('[data-copy-contact="instagram"]');
        if (copyBtn) copyBtn.dataset.copyValue = handle;
      }
      const label = link.querySelector('[data-social-label]');
      if (label && key === 'instagram') text(label, 'Instagram');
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

  const hydrateSiteContent = (contentMap, aboutPhotos) => {
    const defaults = window.PORTFOLIO_DEFAULTS?.siteContent || {};
    const getSec = (key) => ({ ...(defaults[key] || {}), ...(contentMap?.[key] || {}) });

    // Global & Navbar
    const g = getSec('global');
    if (g.title) document.title = g.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && g.meta_description) metaDesc.setAttribute('content', g.meta_description);
    if (g.brand_wordmark) {
      const [lhs, rhs] = String(g.brand_wordmark).split('.');
      document.querySelectorAll('.nav-brand-text').forEach((el) => {
        if (rhs !== undefined) {
          const dot = element('span', 'wordmark-dot', '.');
          el.replaceChildren(document.createTextNode(lhs), dot, document.createTextNode(rhs));
        } else {
          el.textContent = g.brand_wordmark;
        }
      });
    }

    // 01 Hero
    const hero = getSec('hero');
    const heroSub = document.querySelector('.hero .hero-bottom p');
    if (heroSub && hero.subheadline) text(heroSub, hero.subheadline);
    const heroCta = document.querySelector('.kinetic-explore-cta > span:first-child');
    if (heroCta && hero.cta_text) text(heroCta, hero.cta_text);
    const heroFooterItems = document.querySelectorAll('.hero-footer > div b');
    if (heroFooterItems[0] && hero.telemetry_based_in) text(heroFooterItems[0], hero.telemetry_based_in);
    if (heroFooterItems[1] && hero.telemetry_what_i_do) text(heroFooterItems[1], hero.telemetry_what_i_do);
    const heroPreset = typeof hero.default_kinetic_preset === 'string' && hero.default_kinetic_preset
      ? hero.default_kinetic_preset.toLowerCase()
      : 'identity';
    const heroModeLabels = Array.isArray(hero.mode_labels) ? hero.mode_labels : null;
    window.__HERO_DEFAULT_PRESET = heroPreset;
    window.__HERO_MODE_LABELS = heroModeLabels;
    document.dispatchEvent(new CustomEvent('portfolio:hero-preset-config', {
      detail: { preset: heroPreset, labels: heroModeLabels },
    }));

    // 02 Services
    const svc = getSec('services');
    const svcKicker = document.querySelector('#services .section-kicker span');
    if (svcKicker && svc.eyebrow) text(svcKicker, svc.eyebrow);
    const svcSub = document.querySelector('#services .bp-statement');
    if (svcSub && svc.subcopy) text(svcSub, svc.subcopy);
    if (Array.isArray(svc.items)) {
      document.querySelectorAll('#services .bp-col').forEach((col, idx) => {
        const item = svc.items[idx];
        if (!item) return;
        text(col.querySelector('.bp-idx'), item.index);
        text(col.querySelector('.bp-col-title'), item.title);
        text(col.querySelector('.bp-col-desc'), item.description);
        text(col.querySelector('.bp-col-stack'), item.stack);
      });
    }

    // 03 Work Section labels
    const workSec = getSec('work_section');
    const workKicker = document.querySelector('#work .section-kicker > span:first-child');
    if (workKicker && workSec.eyebrow) text(workKicker, workSec.eyebrow);

    // 04 About + Active 3D ID Card Photo
    const about = getSec('about');
    const aboutKicker = document.querySelector('#about .section-kicker span');
    if (aboutKicker && about.eyebrow) text(aboutKicker, about.eyebrow);
    const aboutLead = document.querySelector('#about .about-lead');
    if (aboutLead && contentMap?.about?.bio_lead) text(aboutLead, about.bio_lead);
    const cardName = document.querySelector('#about .id-name');
    if (cardName && about.card_name) text(cardName, about.card_name);
    const cardRole = document.querySelector('#about .id-role');
    if (cardRole && about.card_role) text(cardRole, about.card_role);
    const cardBackCode = document.querySelector('#about .id-topline > span:first-child');
    if (cardBackCode && about.card_back_code) text(cardBackCode, about.card_back_code);

    const activePhoto = (Array.isArray(aboutPhotos) ? aboutPhotos : []).find((p) => p && p.is_active)
      || (Array.isArray(aboutPhotos) ? aboutPhotos[0] : null);
    const avatarImg = document.querySelector('img[data-id-avatar]');
    const avatarFallback = document.querySelector('.id-avatar-fallback');
    if (avatarImg && activePhoto?.image_url) {
      const safeSrc = safeMediaUrl(activePhoto.image_url);
      if (safeSrc) {
        avatarImg.loading = 'eager';
        if (avatarImg.getAttribute('src') !== safeSrc) {
          avatarImg.setAttribute('src', safeSrc);
        }
        avatarImg.hidden = false;
        if (avatarFallback) avatarFallback.hidden = true;
      }
    }

    // 06 Contact & Footer Copyright
    const contact = getSec('contact');
    const footerCopy = document.querySelector('.footer-bottom > span');
    if (footerCopy && contact.copyright) text(footerCopy, contact.copyright);
  };

  const render = payload => {
    const projects = (Array.isArray(payload?.projects) ? payload.projects : [])
      .filter(project => project && project.is_published !== false)
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const settings = payload?.settings;
    updateSettings(settings);
    hydrateSiteContent(payload?.siteContent || null, payload?.aboutPhotos || null);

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
    const defaults = window.PORTFOLIO_DEFAULTS || null;
    try {
      const response = await fetch('data/projects.fallback.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Fallback data is unavailable.');
      const json = await response.json();
      return {
        projects: json.projects || defaults?.projects || [],
        settings: json.settings || defaults?.settings || null,
        siteContent: defaults?.siteContent || {},
        aboutPhotos: defaults?.aboutPhotos || [],
      };
    } catch {
      return defaults
        ? {
            projects: defaults.projects,
            settings: defaults.settings,
            siteContent: defaults.siteContent,
            aboutPhotos: defaults.aboutPhotos,
          }
        : null;
    }
  };

  const url = window.SUPABASE_URL || '';
  const anonKey = window.SUPABASE_ANON_KEY || '';
  const configured = Boolean(url && anonKey && window.supabase?.createClient);
  const cached = configured ? readCache() : null;
  if (cached) render(cached);

  loadFallback().then(async fallback => {
    if (!configured) {
      console.warn('[public-cms] Supabase not configured; rendering bundled fallback defaults.');
      if (fallback) render(fallback);
      return;
    }
    try {
      const client = window.supabase.createClient(url, anonKey);
      const [projectResult, settingsResult, contentResult, photoResult] = await Promise.all([
        client.from('projects').select('*').eq('is_published', true).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('settings').select('*').eq('id', 1).maybeSingle(),
        client.from('site_content').select('section_key, content'),
        client.from('about_photos').select('*').order('is_active', { ascending: false }).order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      ]);

      if (projectResult.error) console.warn('[public-cms] projects query failed:', projectResult.error.message);
      if (settingsResult.error) console.warn('[public-cms] settings query failed:', settingsResult.error.message);
      if (contentResult.error) console.warn('[public-cms] site_content query failed:', contentResult.error.message);
      if (photoResult.error) console.warn('[public-cms] about_photos query failed:', photoResult.error.message);

      const siteContent = {};
      if (!contentResult.error && Array.isArray(contentResult.data)) {
        contentResult.data.forEach((row) => {
          if (row?.section_key) siteContent[row.section_key] = row.content || {};
        });
      }

      const payload = {
        projects: (!projectResult.error && Array.isArray(projectResult.data) && projectResult.data.length)
          ? projectResult.data
          : (fallback?.projects || []),
        settings: (!settingsResult.error && settingsResult.data)
          ? settingsResult.data
          : (fallback?.settings || null),
        siteContent: Object.keys(siteContent).length ? siteContent : (fallback?.siteContent || {}),
        aboutPhotos: (!photoResult.error && Array.isArray(photoResult.data) && photoResult.data.length)
          ? photoResult.data
          : (fallback?.aboutPhotos || []),
      };
      render(payload);
      saveCache(payload);
    } catch (err) {
      console.warn('[public-cms] Unexpected Supabase fetch error; falling back to defaults:', err);
      if (fallback) render(fallback);
    }
  });
})();


