(() => {
  const $ = (selector) => document.querySelector(selector);
  const MEDIA_BUCKET = 'portfolio-media';
  const PUBLIC_CACHE_KEY = 'kelvin-portfolio-cms-v2';

  const loginPanel = $('#login-panel');
  const workspace = $('#workspace');
  const notice = $('#admin-message');
  const logoutButton = $('#logout-button');
  const loginForm = $('#login-form');

  // Module 1: Site Content
  const contentSectionNav = $('#content-section-nav');
  const contentForm = $('#content-form');
  const contentFields = $('#content-fields');
  const resetSectionBtn = $('#reset-section-button');
  const restoreAllBtn = $('#restore-all-button');

  // Module 2: Projects
  const projectForm = $('#project-form');
  const projectList = $('#admin-project-list');
  const projectEditor = $('#project-editor');
  const projectState = $('#projects-state');
  const tagInput = $('#tag-input');
  const tagChips = $('#tag-chips');
  const coverInput = $('#cover-file');
  const galleryInput = $('#gallery-files');
  const coverPreview = $('#cover-preview');
  const galleryPreview = $('#gallery-preview');

  // Module 3: About ID Card Photos
  const photoUploadForm = $('#photo-upload-form');
  const aboutPhotoFile = $('#about-photo-file');
  const aboutPhotoCaption = $('#about-photo-caption');
  const photosState = $('#photos-state');
  const photoGrid = $('#admin-photo-grid');

  // Module 4: Settings & Inbox
  const settingsForm = $('#settings-form');
  const inboxState = $('#inbox-state');
  const inboxList = $('#admin-inbox-list');
  const unreadBadge = $('#unread-badge');

  let client = null;
  let siteContentMap = {};
  let activeSectionKey = 'global';
  let projects = [];
  let aboutPhotos = [];
  let inboxMessages = [];

  let tags = [];
  let galleryUrls = [];
  let pendingGallery = [];
  let pendingCover = null;
  let coverUrl = '';
  let slugWasEdited = false;
  let editingId = '';
  let deleteId = '';

  const invalidatePublicCache = () => {
    try { localStorage.removeItem(PUBLIC_CACHE_KEY); } catch { /* ignore */ }
  };

  const setNotice = (message, error = false) => {
    notice.textContent = message || '';
    notice.hidden = !message;
    notice.classList.toggle('is-error', Boolean(error));
  };

  const setBusy = (button, busy, label) => {
    if (!button) return;
    if (busy) {
      button.dataset.originalLabel = button.textContent;
      button.textContent = label || 'Please wait…';
      button.disabled = true;
    } else {
      button.textContent = button.dataset.originalLabel || button.textContent;
      button.disabled = false;
    }
  };

  const messageFrom = (error) => error?.message || 'Something went wrong. Please try again.';

  const safeUrl = (value) => {
    if (!value) return '';
    if (value.startsWith('./') || value.startsWith('/')) return value;
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };

  const slugify = (value) => (value || '').normalize('NFKD').toLowerCase().trim()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 150);

  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  const formatSize = (bytes) => bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

  const webpImage = async (file, maxEdge = 1600) => {
    if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84));
    if (!blob) throw new Error(`Could not convert ${file.name} to WebP.`);
    if (blob.size > 5 * 1024 * 1024) blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.68));
    if (!blob || blob.size > 5 * 1024 * 1024) throw new Error(`${file.name} exceeds the 5 MB limit.`);
    const safeName = `${slugify(file.name.replace(/\.[^.]+$/, '')) || 'media'}.webp`;
    return new File([blob], safeName, { type: 'image/webp' });
  };

  const uploadToStorage = async (file, folder) => {
    const path = `${folder}/${crypto.randomUUID()}.webp`;
    const { data, error } = await client.storage.from(MEDIA_BUCKET).upload(path, file, {
      contentType: 'image/webp',
      upsert: false,
    });
    if (error) throw error;
    const publicUrl = client.storage.from(MEDIA_BUCKET).getPublicUrl(data.path).data?.publicUrl;
    const safe = safeUrl(publicUrl);
    if (!safe) throw new Error('Storage did not return a valid public URL.');
    return { publicUrl: safe, storagePath: data.path };
  };

  const configured = Boolean(window.SUPABASE_URL && window.SUPABASE_ANON_KEY && window.supabase?.createClient);
  if (configured) {
    try { client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY); }
    catch { setNotice('Invalid Supabase URL or anon key. Check site/config.js or Vercel env vars.', true); }
  } else {
    setNotice('Supabase is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel (or site/config.js) and run supabase/schema.sql + supabase/seed.sql.');
  }

  /* ==========================================================================
     AUTH & WORKSPACE BOOTSTRAP
     ========================================================================== */
  const membershipFor = async (user) => {
    const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  };

  const showAuthenticatedWorkspace = async (user) => {
    logoutButton.hidden = false;
    let isAdmin = false;
    try { isAdmin = await membershipFor(user); }
    catch (error) {
      loginPanel.hidden = false;
      workspace.hidden = true;
      setNotice(`Signed in, but admin check failed: ${messageFrom(error)}`, true);
      return;
    }
    if (!isAdmin) {
      loginPanel.hidden = false;
      workspace.hidden = true;
      setNotice('This account is not in public.admin_users. Add its user_id in Supabase SQL Editor.', true);
      return;
    }
    setNotice('Connected to Supabase. All changes publish live immediately.');
    loginPanel.hidden = true;
    workspace.hidden = false;
    await Promise.all([loadSiteContent(), loadProjects(), loadAboutPhotos(), loadSettings(), loadInbox()]);
  };

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!client) { setNotice('Configure Supabase credentials first.', true); return; }
    const button = loginForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Signing in…');
    setNotice('');
    try {
      const values = new FormData(loginForm);
      const { data, error } = await client.auth.signInWithPassword({
        email: String(values.get('email') || '').trim(),
        password: String(values.get('password') || ''),
      });
      if (error) throw error;
      if (!data.user) throw new Error('No user returned from Supabase Auth.');
      await showAuthenticatedWorkspace(data.user);
    } catch (error) {
      setNotice(`Sign-in failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  logoutButton.addEventListener('click', async () => {
    setBusy(logoutButton, true, 'Signing out…');
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      workspace.hidden = true;
      loginPanel.hidden = false;
      logoutButton.hidden = true;
      loginForm.reset();
      setNotice('Signed out cleanly.');
    } catch (error) {
      setNotice(`Sign-out failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(logoutButton, false);
    }
  });

  /* ==========================================================================
     MODULE 1: ALL SITE TEXTS & SECTIONS EDITOR (site_content JSONB)
     ========================================================================== */
  const defaultSectionFor = (key) => structuredClone(window.PORTFOLIO_DEFAULTS?.siteContent?.[key] || {});

  const renderContentEditor = (sectionKey) => {
    activeSectionKey = sectionKey;
    contentSectionNav.querySelectorAll('.section-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.sectionKey === sectionKey);
    });
    const data = { ...defaultSectionFor(sectionKey), ...(siteContentMap[sectionKey] || {}) };
    contentFields.replaceChildren();

    const HERO_PRESET_OPTIONS = [
      { value: 'identity', label: 'IDENTITY — KJ Monogram' },
      { value: 'craft', label: 'CRAFT — Pixel Craft' },
      { value: 'code', label: 'CODE — Matrix Rain' },
      { value: 'pulse', label: 'PULSE — Audio Equalizer' },
    ];

    Object.entries(data).forEach(([fieldKey, val]) => {
      const labelText = fieldKey === 'default_kinetic_preset'
        ? 'Default Kinetic Pixel Preset (Option #1)'
        : fieldKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const wrapper = make('label', '');
      wrapper.append(document.createTextNode(labelText));

      if (sectionKey === 'hero' && fieldKey === 'default_kinetic_preset') {
        const sel = document.createElement('select');
        sel.name = fieldKey;
        const currentVal = String(val || 'identity').toLowerCase();
        HERO_PRESET_OPTIONS.forEach((opt) => {
          const option = document.createElement('option');
          option.value = opt.value;
          option.textContent = opt.label;
          if (opt.value === currentVal) option.selected = true;
          sel.append(option);
        });
        wrapper.append(sel, make('small', '', 'Sets the initial active Hero LED Matrix state & places it as Option #1 on page load.'));
      } else if (typeof val === 'string') {
        const isLong = val.length > 72 || fieldKey.includes('bio') || fieldKey.includes('sub') || fieldKey.includes('desc');
        if (isLong) {
          wrapper.classList.add('span-two');
          const ta = document.createElement('textarea');
          ta.name = fieldKey;
          ta.rows = 3;
          ta.value = val;
          wrapper.append(ta);
        } else {
          const inp = document.createElement('input');
          inp.name = fieldKey;
          inp.value = val;
          wrapper.append(inp);
        }
      } else {
        wrapper.classList.add('span-two');
        const ta = document.createElement('textarea');
        ta.name = fieldKey;
        ta.dataset.jsonField = 'true';
        ta.className = 'is-json';
        ta.rows = Array.isArray(val) && val.length > 3 ? 8 : 4;
        ta.value = JSON.stringify(val, null, 2);
        wrapper.append(ta, make('small', '', 'Structured JSON array/object — edit labels or items directly.'));
      }
      contentFields.append(wrapper);
    });
  };

  const loadSiteContent = async () => {
    try {
      const { data, error } = await client.from('site_content').select('section_key, content');
      if (error) throw error;
      siteContentMap = {};
      (data || []).forEach((row) => {
        if (row?.section_key) siteContentMap[row.section_key] = row.content || {};
      });
      renderContentEditor(activeSectionKey);
    } catch (error) {
      setNotice(`Could not load site_content: ${messageFrom(error)}`, true);
      renderContentEditor(activeSectionKey);
    }
  };

  contentSectionNav.addEventListener('click', (e) => {
    const btn = e.target.closest('.section-pill');
    if (!btn) return;
    renderContentEditor(btn.dataset.sectionKey);
  });

  contentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = contentForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…');
    try {
      const payload = {};
      contentFields.querySelectorAll('input, textarea, select').forEach((el) => {
        if (el.dataset.jsonField === 'true') {
          try { payload[el.name] = JSON.parse(el.value); }
          catch { throw new Error(`Invalid JSON in field "${el.name}".`); }
        } else {
          payload[el.name] = el.value.trim();
        }
      });
      const { error } = await client.from('site_content').upsert(
        { section_key: activeSectionKey, content: payload },
        { onConflict: 'section_key' }
      );
      if (error) throw error;
      siteContentMap[activeSectionKey] = payload;
      invalidatePublicCache();
      setNotice(`Section "${activeSectionKey}" saved to Supabase.`);
    } catch (error) {
      setNotice(`Save failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  resetSectionBtn.addEventListener('click', async () => {
    const defaults = defaultSectionFor(activeSectionKey);
    setBusy(resetSectionBtn, true, 'Resetting…');
    try {
      const { error } = await client.from('site_content').upsert(
        { section_key: activeSectionKey, content: defaults },
        { onConflict: 'section_key' }
      );
      if (error) throw error;
      siteContentMap[activeSectionKey] = defaults;
      renderContentEditor(activeSectionKey);
      invalidatePublicCache();
      setNotice(`Reset "${activeSectionKey}" back to default dummy content.`);
    } catch (error) {
      setNotice(`Reset failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(resetSectionBtn, false);
    }
  });

  restoreAllBtn.addEventListener('click', async () => {
    if (!window.confirm('Restore ALL site text sections in Supabase back to the default dummy content?')) return;
    const allDefaults = window.PORTFOLIO_DEFAULTS?.siteContent || {};
    setBusy(restoreAllBtn, true, 'Restoring…');
    try {
      const rows = Object.entries(allDefaults).map(([section_key, content]) => ({ section_key, content }));
      const { error } = await client.from('site_content').upsert(rows, { onConflict: 'section_key' });
      if (error) throw error;
      siteContentMap = structuredClone(allDefaults);
      renderContentEditor(activeSectionKey);
      invalidatePublicCache();
      setNotice('All site content sections restored to dummy defaults.');
    } catch (error) {
      setNotice(`Restore failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(restoreAllBtn, false);
    }
  });

  /* ==========================================================================
     MODULE 2: PROJECTS MANAGER (Selected Work CRUD)
     ========================================================================== */
  const emptyProjectState = (msg) => { projectState.textContent = msg; projectState.hidden = false; };

  const renderProjects = () => {
    projectList.replaceChildren();
    if (!projects.length) { emptyProjectState('No projects yet. Click "+ New Project" to add one.'); return; }
    projectState.hidden = true;
    projects.forEach((project, index) => {
      const row = make('article', 'admin-project-row');
      const details = make('div', '');
      details.append(make('h3', '', project.title || 'Untitled project'));
      details.append(make('p', '', `${project.slug} · ${project.category || 'Uncategorized'} · ${project.year || '—'}`));
      const actions = make('div', 'row-actions');
      const publishedLabel = make('label', 'publish-toggle', 'Published');
      const published = document.createElement('input');
      published.type = 'checkbox';
      published.checked = Boolean(project.is_published);
      published.addEventListener('change', () => togglePublished(project, published.checked));
      publishedLabel.prepend(published);
      const up = make('button', 'button button-quiet', '↑');
      up.type = 'button'; up.disabled = index === 0; up.setAttribute('aria-label', 'Move up');
      up.addEventListener('click', () => reorderProject(index, index - 1));
      const down = make('button', 'button button-quiet', '↓');
      down.type = 'button'; down.disabled = index === projects.length - 1; down.setAttribute('aria-label', 'Move down');
      down.addEventListener('click', () => reorderProject(index, index + 1));
      const edit = make('button', 'button button-quiet', 'Edit');
      edit.type = 'button'; edit.addEventListener('click', () => openEditor(project));
      actions.append(publishedLabel, up, down, edit);
      row.append(details, actions);
      projectList.append(row);
    });
  };

  const loadProjects = async () => {
    emptyProjectState('Loading projects…');
    try {
      const { data, error } = await client.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
      if (error) throw error;
      projects = data || [];
      renderProjects();
    } catch (error) {
      emptyProjectState(`Could not load projects: ${messageFrom(error)}`);
    }
  };

  const togglePublished = async (project, isPublished) => {
    try {
      const { error } = await client.from('projects').update({ is_published: isPublished }).eq('id', project.id);
      if (error) throw error;
      invalidatePublicCache();
      setNotice(`${project.title} ${isPublished ? 'published' : 'unpublished'}.`);
      await loadProjects();
    } catch (error) {
      setNotice(`Update failed: ${messageFrom(error)}`, true);
      await loadProjects();
    }
  };

  const reorderProject = async (from, to) => {
    if (to < 0 || to >= projects.length) return;
    const arranged = [...projects];
    const [moved] = arranged.splice(from, 1);
    arranged.splice(to, 0, moved);
    setNotice('Saving project order…');
    for (let idx = 0; idx < arranged.length; idx++) {
      const { error } = await client.from('projects').update({ sort_order: idx }).eq('id', arranged[idx].id);
      if (error) { setNotice(`Reorder failed: ${messageFrom(error)}`, true); await loadProjects(); return; }
    }
    invalidatePublicCache();
    setNotice('Project order saved.');
    await loadProjects();
  };

  const renderTags = () => {
    tagChips.replaceChildren();
    tags.forEach((tag, index) => {
      const chip = make('span', 'tag-chip', tag);
      const remove = make('button', '', '×');
      remove.type = 'button';
      remove.addEventListener('click', () => { tags.splice(index, 1); renderTags(); });
      chip.append(remove);
      tagChips.append(chip);
    });
  };

  const addTag = () => {
    const val = tagInput.value.trim();
    if (val && !tags.some((t) => t.toLowerCase() === val.toLowerCase())) tags.push(val);
    tagInput.value = '';
    renderTags();
  };
  $('#add-tag-button').addEventListener('click', addTag);
  tagInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } });

  const renderCover = () => {
    coverPreview.replaceChildren();
    if (pendingCover?.preview) {
      const img = document.createElement('img'); img.src = pendingCover.preview; img.alt = 'Cover preview';
      coverPreview.append(img, make('span', 'upload-size', `${pendingCover.file.name} · ${formatSize(pendingCover.file.size)} WebP`));
    } else if (coverUrl) {
      const img = document.createElement('img'); img.src = coverUrl; img.alt = 'Current cover'; img.loading = 'lazy';
      coverPreview.append(img);
    }
  };

  const renderGallery = () => {
    galleryPreview.replaceChildren();
    galleryUrls.forEach((url, index) => {
      const item = make('div', 'gallery-thumb');
      const img = document.createElement('img'); img.src = url; img.alt = `Gallery ${index + 1}`; img.loading = 'lazy';
      const remove = make('button', 'button button-quiet', 'Remove'); remove.type = 'button';
      remove.addEventListener('click', () => { galleryUrls.splice(index, 1); renderGallery(); });
      item.append(img, remove); galleryPreview.append(item);
    });
    pendingGallery.forEach((item, index) => {
      const thumb = make('div', 'gallery-thumb');
      const img = document.createElement('img'); img.src = item.preview; img.alt = `Pending ${index + 1}`;
      const remove = make('button', 'button button-quiet', 'Remove'); remove.type = 'button';
      remove.addEventListener('click', () => { URL.revokeObjectURL(item.preview); pendingGallery.splice(index, 1); renderGallery(); });
      thumb.append(img, make('span', 'upload-size', `${formatSize(item.file.size)} WebP`), remove);
      galleryPreview.append(thumb);
    });
  };

  coverInput.addEventListener('change', async () => {
    pendingCover = null;
    const file = coverInput.files?.[0];
    if (!file) { renderCover(); return; }
    try {
      const converted = await webpImage(file, 1600);
      pendingCover = { file: converted, preview: URL.createObjectURL(converted) };
      renderCover(); setNotice(`Cover ready (${formatSize(converted.size)} WebP).`);
    } catch (error) { coverInput.value = ''; renderCover(); setNotice(messageFrom(error), true); }
  });

  galleryInput.addEventListener('change', async () => {
    const files = [...(galleryInput.files || [])];
    if (!files.length) return;
    try {
      const converted = await Promise.all(files.map((f) => webpImage(f, 1600)));
      converted.forEach((file) => pendingGallery.push({ file, preview: URL.createObjectURL(file) }));
      renderGallery(); galleryInput.value = '';
    } catch (error) { setNotice(messageFrom(error), true); }
  });

  const resetEditor = () => {
    projectForm.reset();
    projectForm.elements.namedItem('sort_order').value = String(projects.length);
    projectEditor.hidden = true;
    tags = []; galleryUrls = []; pendingGallery.forEach((item) => URL.revokeObjectURL(item.preview)); pendingGallery = [];
    if (pendingCover?.preview) URL.revokeObjectURL(pendingCover.preview);
    pendingCover = null; coverUrl = ''; editingId = ''; slugWasEdited = false; deleteId = '';
    coverInput.value = ''; galleryInput.value = '';
    $('#delete-project-button').hidden = true; $('#delete-confirmation').hidden = true;
    coverPreview.replaceChildren(); galleryPreview.replaceChildren();
  };

  const openEditor = (project) => {
    resetEditor();
    projectEditor.hidden = false;
    projectEditor.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (!project) { $('#project-editor-title').textContent = 'New project'; return; }
    editingId = project.id;
    slugWasEdited = true;
    $('#project-editor-title').textContent = `Edit ${project.title}`;
    $('#delete-project-button').hidden = false;
    for (const field of ['id', 'title', 'slug', 'summary', 'description', 'category', 'year', 'role', 'live_url', 'repo_url', 'sort_order']) {
      projectForm.elements.namedItem(field).value = project[field] ?? '';
    }
    projectForm.elements.namedItem('is_published').checked = Boolean(project.is_published);
    projectForm.elements.namedItem('is_featured').checked = project.is_featured !== false;
    tags = Array.isArray(project.tags) ? [...project.tags] : [];
    galleryUrls = Array.isArray(project.gallery) ? project.gallery.filter(safeUrl) : [];
    coverUrl = safeUrl(project.cover_image_url);
    renderTags(); renderCover(); renderGallery();
  };

  $('#new-project-button').addEventListener('click', () => openEditor(null));
  $('#cancel-project-button').addEventListener('click', resetEditor);
  projectForm.elements.namedItem('title').addEventListener('input', (e) => {
    if (!slugWasEdited) projectForm.elements.namedItem('slug').value = slugify(e.target.value);
  });
  projectForm.elements.namedItem('slug').addEventListener('input', () => { slugWasEdited = true; });

  projectForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = projectForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…'); setNotice('');
    try {
      const values = new FormData(projectForm);
      const title = String(values.get('title') || '').trim();
      const slug = slugify(String(values.get('slug') || ''));
      if (!title || !slug) throw new Error('Title and slug are required.');
      const liveValue = String(values.get('live_url') || '').trim();
      const repoValue = String(values.get('repo_url') || '').trim();
      if (liveValue && !safeUrl(liveValue)) throw new Error('Live URL must use HTTPS.');
      if (repoValue && !safeUrl(repoValue)) throw new Error('Repository URL must use HTTPS.');
      const record = {
        slug, title,
        summary: String(values.get('summary') || '').trim(),
        description: String(values.get('description') || '').trim(),
        category: String(values.get('category') || '').trim(),
        year: values.get('year') ? Number(values.get('year')) : null,
        role: String(values.get('role') || '').trim(),
        tags: [...tags],
        live_url: safeUrl(liveValue),
        repo_url: safeUrl(repoValue),
        cover_image_url: coverUrl,
        gallery: [...galleryUrls],
        is_published: projectForm.elements.namedItem('is_published').checked,
        is_featured: projectForm.elements.namedItem('is_featured').checked,
        sort_order: Number(values.get('sort_order')) || 0,
      };
      const res = editingId
        ? await client.from('projects').update(record).eq('id', editingId).select('*').single()
        : await client.from('projects').insert(record).select('*').single();
      if (res.error) throw res.error;
      const saved = res.data;

      let imageChanged = false;
      if (pendingCover) {
        const up = await uploadToStorage(pendingCover.file, `projects/${saved.id}`);
        record.cover_image_url = up.publicUrl;
        imageChanged = true;
      }
      if (pendingGallery.length) {
        const ups = await Promise.all(pendingGallery.map((item) => uploadToStorage(item.file, `projects/${saved.id}`)));
        record.gallery = [...record.gallery, ...ups.map((u) => u.publicUrl)];
        imageChanged = true;
      }
      if (imageChanged) {
        const upRes = await client.from('projects').update({ cover_image_url: record.cover_image_url, gallery: record.gallery }).eq('id', saved.id);
        if (upRes.error) throw upRes.error;
      }
      invalidatePublicCache();
      setNotice('Project saved to Supabase.');
      resetEditor();
      await loadProjects();
    } catch (error) {
      setNotice(`Could not save project: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  $('#delete-project-button').addEventListener('click', () => {
    deleteId = editingId;
    $('#delete-confirmation').hidden = !deleteId;
  });
  $('#keep-project-button').addEventListener('click', () => { deleteId = ''; $('#delete-confirmation').hidden = true; });
  $('#confirm-delete-button').addEventListener('click', async (event) => {
    if (!deleteId) return;
    const button = event.currentTarget;
    setBusy(button, true, 'Deleting…');
    try {
      const { error } = await client.from('projects').delete().eq('id', deleteId);
      if (error) throw error;
      invalidatePublicCache();
      setNotice('Project deleted.');
      resetEditor();
      await loadProjects();
    } catch (error) {
      setNotice(`Delete failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  /* ==========================================================================
     MODULE 3: ABOUT ID CARD PHOTOS MANAGER (about_photos + Storage)
     ========================================================================== */
  const renderAboutPhotos = () => {
    photoGrid.replaceChildren();
    if (!aboutPhotos.length) {
      photosState.textContent = 'No portrait photos yet. Upload one above to display on the 3D ID Card.';
      photosState.hidden = false;
      return;
    }
    photosState.hidden = true;
    aboutPhotos.forEach((photo) => {
      const card = make('article', `photo-card${photo.is_active ? ' is-active' : ''}`);
      const frame = make('div', 'photo-card-frame');
      const img = document.createElement('img');
      img.src = safeUrl(photo.image_url) || '/assets/profile/kelvin.jpeg';
      img.alt = photo.caption || 'ID card portrait';
      img.loading = 'lazy';
      frame.append(img);

      const meta = make('div', 'photo-card-meta');
      meta.append(
        make('span', '', photo.caption || 'Portrait'),
        make('span', photo.is_active ? 'active-tag' : '', photo.is_active ? '● ACTIVE' : 'INACTIVE')
      );

      const actions = make('div', 'photo-card-actions');
      const activateBtn = make('button', 'button button-emerald', photo.is_active ? 'Active' : 'Set Active');
      activateBtn.type = 'button';
      activateBtn.disabled = Boolean(photo.is_active);
      activateBtn.addEventListener('click', () => setActivePhoto(photo));

      const deleteBtn = make('button', 'button button-danger', 'Delete');
      deleteBtn.type = 'button';
      deleteBtn.addEventListener('click', () => deleteAboutPhoto(photo));

      actions.append(activateBtn, deleteBtn);
      card.append(frame, meta, actions);
      photoGrid.append(card);
    });
  };

  const loadAboutPhotos = async () => {
    photosState.textContent = 'Loading photos…';
    photosState.hidden = false;
    try {
      const { data, error } = await client.from('about_photos').select('*').order('is_active', { ascending: false }).order('created_at', { ascending: false });
      if (error) throw error;
      aboutPhotos = data || [];
      renderAboutPhotos();
    } catch (error) {
      photosState.textContent = `Could not load photos: ${messageFrom(error)}`;
    }
  };

  const setActivePhoto = async (photo) => {
    try {
      await client.from('about_photos').update({ is_active: false }).neq('id', photo.id);
      const { error } = await client.from('about_photos').update({ is_active: true }).eq('id', photo.id);
      if (error) throw error;
      invalidatePublicCache();
      setNotice('Active 3D ID Card photo updated.');
      await loadAboutPhotos();
    } catch (error) {
      setNotice(`Could not activate photo: ${messageFrom(error)}`, true);
    }
  };

  const deleteAboutPhoto = async (photo) => {
    if (!window.confirm('Delete this photo from both database and Supabase Storage?')) return;
    try {
      if (photo.storage_path) {
        await client.storage.from(MEDIA_BUCKET).remove([photo.storage_path]);
      }
      const { error } = await client.from('about_photos').delete().eq('id', photo.id);
      if (error) throw error;
      invalidatePublicCache();
      setNotice('Photo deleted.');
      await loadAboutPhotos();
    } catch (error) {
      setNotice(`Delete failed: ${messageFrom(error)}`, true);
    }
  };

  photoUploadForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = aboutPhotoFile.files?.[0];
    if (!file) return;
    const button = photoUploadForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Uploading…');
    try {
      const converted = await webpImage(file, 1200);
      const { publicUrl, storagePath } = await uploadToStorage(converted, 'about');
      await client.from('about_photos').update({ is_active: false }).eq('is_active', true);
      const { error } = await client.from('about_photos').insert({
        image_url: publicUrl,
        storage_path: storagePath,
        caption: aboutPhotoCaption.value.trim() || 'ID Card Portrait',
        is_active: true,
        sort_order: 0,
      });
      if (error) throw error;
      photoUploadForm.reset();
      invalidatePublicCache();
      setNotice('New portrait uploaded and set as active ID Card photo.');
      await loadAboutPhotos();
    } catch (error) {
      setNotice(`Photo upload failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  /* ==========================================================================
     MODULE 4: SETTINGS & CONTACT INBOX
     ========================================================================== */
  const loadSettings = async () => {
    try {
      const { data, error } = await client.from('settings').select('*').eq('id', 1).maybeSingle();
      if (error) throw error;
      if (!data) return;
      for (const [key, value] of Object.entries(data)) {
        const field = settingsForm.elements.namedItem(key);
        if (!field) continue;
        if (field.type === 'checkbox') field.checked = Boolean(value);
        else field.value = value ?? '';
      }
    } catch (error) {
      setNotice(`Could not load settings: ${messageFrom(error)}`, true);
    }
  };

  settingsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = settingsForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…');
    try {
      const values = new FormData(settingsForm);
      const email = String(values.get('email') || '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
      const record = { id: 1, available_for_projects: settingsForm.elements.namedItem('available_for_projects').checked };
      for (const key of ['availability_text', 'email', 'location']) record[key] = String(values.get(key) || '').trim();
      record.whatsapp_number = String(values.get('whatsapp_number') || '').replace(/\D/g, '');
      for (const key of ['github_url', 'instagram_url']) {
        const value = String(values.get(key) || '').trim();
        if (value && !safeUrl(value)) throw new Error(`${key.replace('_url', '')} must use HTTPS.`);
        record[key] = safeUrl(value);
      }
      const { error } = await client.from('settings').upsert(record, { onConflict: 'id' });
      if (error) throw error;
      invalidatePublicCache();
      setNotice('Settings saved.');
    } catch (error) {
      setNotice(`Could not save settings: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  const renderInbox = () => {
    inboxList.replaceChildren();
    const unreadCount = inboxMessages.filter((m) => !m.is_read).length;
    unreadBadge.textContent = String(unreadCount);
    unreadBadge.hidden = unreadCount === 0;

    if (!inboxMessages.length) {
      inboxState.textContent = 'No contact messages yet.';
      inboxState.hidden = false;
      return;
    }
    inboxState.hidden = true;
    inboxMessages.forEach((msg) => {
      const row = make('article', `inbox-row${msg.is_read ? '' : ' is-unread'}`);
      const info = make('div', '');
      info.append(
        make('h3', '', `${msg.name} ${msg.subject ? `— ${msg.subject}` : ''}`),
        make('p', 'inbox-meta', `${msg.email} · ${new Date(msg.created_at).toLocaleString()}`),
        make('p', 'inbox-body', msg.message)
      );
      const actions = make('div', 'row-actions');
      const toggleBtn = make('button', 'button button-quiet', msg.is_read ? 'Mark Unread' : 'Mark Read');
      toggleBtn.type = 'button';
      toggleBtn.addEventListener('click', async () => {
        await client.from('contact_messages').update({ is_read: !msg.is_read }).eq('id', msg.id);
        await loadInbox();
      });
      const delBtn = make('button', 'button button-danger', 'Delete');
      delBtn.type = 'button';
      delBtn.addEventListener('click', async () => {
        await client.from('contact_messages').delete().eq('id', msg.id);
        await loadInbox();
      });
      actions.append(toggleBtn, delBtn);
      row.append(info, actions);
      inboxList.append(row);
    });
  };

  const loadInbox = async () => {
    inboxState.textContent = 'Loading messages…';
    inboxState.hidden = false;
    try {
      const { data, error } = await client.from('contact_messages').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      inboxMessages = data || [];
      renderInbox();
    } catch (error) {
      inboxState.textContent = `Could not load inbox: ${messageFrom(error)}`;
    }
  };
  $('#refresh-inbox-button').addEventListener('click', loadInbox);

  /* ==========================================================================
     FULL JSON BACKUP EXPORT & TAB NAVIGATION
     ========================================================================== */
  $('#export-button').addEventListener('click', async () => {
    const button = $('#export-button'); setBusy(button, true, 'Exporting…');
    try {
      const [contentRes, projRes, photoRes, setRes, msgRes] = await Promise.all([
        client.from('site_content').select('*'),
        client.from('projects').select('*').order('sort_order', { ascending: true }),
        client.from('about_photos').select('*').order('sort_order', { ascending: true }),
        client.from('settings').select('*').eq('id', 1).maybeSingle(),
        client.from('contact_messages').select('*').order('created_at', { ascending: false }),
      ]);
      const backup = {
        exported_at: new Date().toISOString(),
        site_content: contentRes.data || [],
        projects: projRes.data || [],
        about_photos: photoRes.data || [],
        settings: setRes.data || null,
        contact_messages: msgRes.data || [],
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = make('a'); link.href = url; link.download = 'kelvin-portfolio-full-backup.json';
      document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      setNotice('Full JSON backup downloaded.');
    } catch (error) {
      setNotice(`Export failed: ${messageFrom(error)}`, true);
    } finally {
      setBusy(button, false);
    }
  });

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('.cms-panel').forEach((panel) => {
        panel.hidden = panel.id !== tab.dataset.panel;
      });
    });
  });

  if (client) {
    client.auth.getSession().then(({ data, error }) => {
      if (error) { setNotice(`Session check failed: ${messageFrom(error)}`, true); return; }
      if (data.session?.user) showAuthenticatedWorkspace(data.session.user);
    }).catch((error) => setNotice(`Session check failed: ${messageFrom(error)}`, true));
  }
})();
