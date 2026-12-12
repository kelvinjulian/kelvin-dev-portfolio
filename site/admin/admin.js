(() => {
  const $ = selector => document.querySelector(selector);
  const loginPanel = $('#login-panel');
  const workspace = $('#workspace');
  const notice = $('#admin-message');
  const logoutButton = $('#logout-button');
  const loginForm = $('#login-form');
  const projectForm = $('#project-form');
  const settingsForm = $('#settings-form');
  const projectList = $('#admin-project-list');
  const projectEditor = $('#project-editor');
  const projectState = $('#projects-state');
  const tagInput = $('#tag-input');
  const tagChips = $('#tag-chips');
  const coverInput = $('#cover-file');
  const galleryInput = $('#gallery-files');
  const coverPreview = $('#cover-preview');
  const galleryPreview = $('#gallery-preview');

  let client = null;
  let projects = [];
  let tags = [];
  let galleryUrls = [];
  let pendingGallery = [];
  let pendingCover = null;
  let coverUrl = '';
  let slugWasEdited = false;
  let editingId = '';
  let deleteId = '';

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
  const messageFrom = error => error?.message || 'Something went wrong. Please try again.';
  const safeUrl = value => {
    if (!value) return '';
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const slugify = value => (value || '').normalize('NFKD').toLowerCase().trim()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 150);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const emptyState = message => { projectState.textContent = message; projectState.hidden = false; };

  const configured = Boolean(window.SUPABASE_URL && window.SUPABASE_ANON_KEY && window.supabase?.createClient);
  if (configured) {
    try { client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY); }
    catch { setNotice('The Supabase URL or public anon key is not valid. Check site/config.js.', true); }
  } else setNotice('CMS is not configured yet. Add your Supabase project URL and public anon key to site/config.js, then reload this page.');

  const membershipFor = async user => {
    const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  };

  const showAuthenticatedWorkspace = async user => {
    logoutButton.hidden = false;
    let isAdmin = false;
    try { isAdmin = await membershipFor(user); }
    catch (error) {
      loginPanel.hidden = false;
      workspace.hidden = true;
      setNotice(`Signed in, but admin access could not be checked: ${messageFrom(error)}`, true);
      return;
    }
    if (!isAdmin) {
      loginPanel.hidden = false;
      workspace.hidden = true;
      setNotice('This account is signed in but is not an admin. Ask the project owner to add its user ID to the admin_users table.', true);
      return;
    }
    setNotice('Signed in. Your project changes publish through Supabase.');
    loginPanel.hidden = true;
    workspace.hidden = false;
    await Promise.all([loadProjects(), loadSettings()]);
  };

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!client) { setNotice('CMS is not configured. Add the Supabase URL and public anon key first.', true); return; }
    const button = loginForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Signing in…');
    setNotice('');
    try {
      const values = new FormData(loginForm);
      const { data, error } = await client.auth.signInWithPassword({
        email: String(values.get('email') || '').trim(),
        password: String(values.get('password') || '')
      });
      if (error) throw error;
      if (!data.user) throw new Error('Sign-in succeeded but no user was returned.');
      await showAuthenticatedWorkspace(data.user);
    } catch (error) { setNotice(`Could not sign in: ${messageFrom(error)}`, true); }
    finally { setBusy(button, false); }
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
      setNotice('You are signed out.');
    } catch (error) { setNotice(`Could not sign out: ${messageFrom(error)}`, true); }
    finally { setBusy(logoutButton, false); }
  });

  const renderProjects = () => {
    projectList.replaceChildren();
    if (!projects.length) { emptyState('No projects yet. Create your first project to get started.'); return; }
    projectState.hidden = true;
    projects.forEach((project, index) => {
      const row = make('article', 'admin-project-row');
      const details = make('div', 'admin-project-details');
      details.append(make('h3', '', project.title || 'Untitled project'));
      details.append(make('p', '', `${project.slug} · ${project.category || 'Uncategorized'} · ${project.year || 'Year not set'}`));
      const actions = make('div', 'row-actions');
      const publishedLabel = make('label', 'publish-toggle', 'Published');
      const published = document.createElement('input');
      published.type = 'checkbox';
      published.checked = Boolean(project.is_published);
      published.setAttribute('aria-label', `Published: ${project.title}`);
      published.addEventListener('change', () => togglePublished(project, published.checked));
      publishedLabel.prepend(published);
      actions.append(publishedLabel);
      const up = make('button', 'button button-quiet', 'Move up');
      up.type = 'button'; up.disabled = index === 0;
      up.setAttribute('aria-label', `Move ${project.title} up`);
      up.addEventListener('click', () => reorder(index, index - 1));
      const down = make('button', 'button button-quiet', 'Move down');
      down.type = 'button'; down.disabled = index === projects.length - 1;
      down.setAttribute('aria-label', `Move ${project.title} down`);
      down.addEventListener('click', () => reorder(index, index + 1));
      const edit = make('button', 'button button-quiet', 'Edit');
      edit.type = 'button'; edit.addEventListener('click', () => openEditor(project));
      actions.append(up, down, edit);
      row.append(details, actions);
      projectList.append(row);
    });
  };

  const loadProjects = async () => {
    emptyState('Loading projects…');
    try {
      const { data, error } = await client.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
      if (error) throw error;
      projects = data || [];
      renderProjects();
    } catch (error) { emptyState(`Could not load projects: ${messageFrom(error)}`); setNotice(`Project load failed: ${messageFrom(error)}`, true); }
  };

  const togglePublished = async (project, published) => {
    try {
      const { error } = await client.from('projects').update({ is_published: published }).eq('id', project.id);
      if (error) throw error;
      setNotice(`${project.title} is ${published ? 'published' : 'unpublished'}.`);
      await loadProjects();
    } catch (error) { setNotice(`Could not change publish status: ${messageFrom(error)}`, true); await loadProjects(); }
  };

  const reorder = async (from, to) => {
    if (to < 0 || to >= projects.length) return;
    const arranged = [...projects];
    const [moved] = arranged.splice(from, 1);
    arranged.splice(to, 0, moved);
    setNotice('Saving project order…');
    for (let index = 0; index < arranged.length; index += 1) {
      const { error } = await client.from('projects').update({ sort_order: index }).eq('id', arranged[index].id);
      if (error) { setNotice(`Could not finish reordering: ${messageFrom(error)}`, true); await loadProjects(); return; }
    }
    setNotice('Project order saved.');
    await loadProjects();
  };

  const renderTags = () => {
    tagChips.replaceChildren();
    tags.forEach((tag, index) => {
      const chip = make('span', 'tag-chip', tag);
      const remove = make('button', '', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${tag} tag`);
      remove.addEventListener('click', () => { tags.splice(index, 1); renderTags(); });
      chip.append(remove);
      tagChips.append(chip);
    });
  };
  const addTag = () => {
    const value = tagInput.value.trim();
    if (value && !tags.some(tag => tag.toLowerCase() === value.toLowerCase())) tags.push(value);
    tagInput.value = '';
    renderTags();
  };
  $('#add-tag-button').addEventListener('click', addTag);
  tagInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); addTag(); } });

  const safeImagePreview = (container, url, label) => {
    const safe = safeUrl(url);
    if (!safe) return;
    const image = document.createElement('img');
    image.src = safe;
    image.alt = label;
    image.loading = 'lazy';
    container.append(image);
  };
  const renderCover = () => {
    coverPreview.replaceChildren();
    if (pendingCover?.preview) {
      const image = document.createElement('img'); image.src = pendingCover.preview; image.alt = 'Selected cover image preview';
      const label = make('span', 'upload-size', `${pendingCover.file.name} · ${formatSize(pendingCover.file.size)} WebP`);
      coverPreview.append(image, label);
    } else if (coverUrl) safeImagePreview(coverPreview, coverUrl, 'Current cover image');
  };
  const renderGallery = () => {
    galleryPreview.replaceChildren();
    galleryUrls.forEach((url, index) => {
      const item = make('div', 'gallery-thumb');
      safeImagePreview(item, url, `Gallery image ${index + 1}`);
      const remove = make('button', 'button button-quiet', 'Remove'); remove.type = 'button';
      remove.addEventListener('click', () => { galleryUrls.splice(index, 1); renderGallery(); });
      item.append(remove); galleryPreview.append(item);
    });
    pendingGallery.forEach((item, index) => {
      const thumb = make('div', 'gallery-thumb');
      const image = document.createElement('img'); image.src = item.preview; image.alt = `Selected gallery image ${index + 1}`;
      thumb.append(image, make('span', 'upload-size', `${formatSize(item.file.size)} WebP`));
      const remove = make('button', 'button button-quiet', 'Remove'); remove.type = 'button';
      remove.addEventListener('click', () => { URL.revokeObjectURL(item.preview); pendingGallery.splice(index, 1); renderGallery(); });
      thumb.append(remove); galleryPreview.append(thumb);
    });
  };
  const formatSize = bytes => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  const webpImage = async file => {
    if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .82));
    if (!blob) throw new Error(`Could not convert ${file.name} to WebP.`);
    if (blob.size > 5 * 1024 * 1024) blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .68));
    if (!blob || blob.size > 5 * 1024 * 1024) throw new Error(`${file.name} is still over the 5 MB upload limit after resizing.`);
    const safeName = `${slugify(file.name.replace(/\.[^.]+$/, '')) || 'project-image'}.webp`;
    return new File([blob], safeName, { type: 'image/webp' });
  };

  coverInput.addEventListener('change', async () => {
    pendingCover = null;
    const file = coverInput.files?.[0];
    if (!file) { renderCover(); return; }
    setNotice('Resizing cover image…');
    try {
      const converted = await webpImage(file);
      pendingCover = { file: converted, preview: URL.createObjectURL(converted) };
      renderCover(); setNotice(`Cover ready: ${formatSize(converted.size)} WebP.`);
    } catch (error) { coverInput.value = ''; renderCover(); setNotice(messageFrom(error), true); }
  });
  galleryInput.addEventListener('change', async () => {
    const files = [...(galleryInput.files || [])];
    if (!files.length) return;
    setNotice(`Resizing ${files.length} gallery image${files.length === 1 ? '' : 's'}…`);
    try {
      const converted = await Promise.all(files.map(webpImage));
      converted.forEach(file => pendingGallery.push({ file, preview: URL.createObjectURL(file) }));
      renderGallery(); setNotice(`${converted.length} gallery image${converted.length === 1 ? '' : 's'} ready to upload.`);
      galleryInput.value = '';
    } catch (error) { setNotice(messageFrom(error), true); }
  });

  const resetEditor = () => {
    projectForm.reset();
    projectForm.elements.namedItem('sort_order').value = String(projects.length);
    projectEditor.hidden = true;
    tags = []; galleryUrls = []; pendingGallery.forEach(item => URL.revokeObjectURL(item.preview)); pendingGallery = [];
    if (pendingCover?.preview) URL.revokeObjectURL(pendingCover.preview);
    pendingCover = null; coverUrl = ''; editingId = ''; slugWasEdited = false; deleteId = '';
    coverInput.value = ''; galleryInput.value = '';
    $('#delete-project-button').hidden = true; $('#delete-confirmation').hidden = true;
    coverPreview.replaceChildren(); galleryPreview.replaceChildren();
  };

  const openEditor = project => {
    resetEditor();
    projectEditor.hidden = false;
    projectEditor.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (!project) {
      $('#project-editor-title').textContent = 'New project';
      return;
    }
    editingId = project.id;
    slugWasEdited = true;
    $('#project-editor-title').textContent = `Edit ${project.title}`;
    $('#delete-project-button').hidden = false;
    for (const field of ['id','title','slug','summary','description','category','year','role','live_url','repo_url','sort_order']) {
      const input = projectForm.elements.namedItem(field);
      input.value = project[field] ?? '';
    }
    projectForm.elements.namedItem('is_published').checked = Boolean(project.is_published);
    tags = Array.isArray(project.tags) ? [...project.tags] : [];
    galleryUrls = Array.isArray(project.gallery) ? project.gallery.filter(safeUrl) : [];
    coverUrl = safeUrl(project.cover_image_url);
    renderTags(); renderCover(); renderGallery();
  };
  $('#new-project-button').addEventListener('click', () => openEditor(null));
  $('#cancel-project-button').addEventListener('click', resetEditor);
  projectForm.elements.namedItem('title').addEventListener('input', event => {
    if (!slugWasEdited) projectForm.elements.namedItem('slug').value = slugify(event.target.value);
  });
  projectForm.elements.namedItem('slug').addEventListener('input', () => { slugWasEdited = true; });

  const uploadImage = async (file, projectId) => {
    const path = `${projectId}/${crypto.randomUUID()}.webp`;
    const { data, error } = await client.storage.from('project-images').upload(path, file, { contentType: 'image/webp', upsert: false });
    if (error) throw error;
    const publicUrl = client.storage.from('project-images').getPublicUrl(data.path).data?.publicUrl;
    const safe = safeUrl(publicUrl);
    if (!safe) throw new Error('Storage did not return a secure public image URL.');
    return safe;
  };

  projectForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = projectForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…'); setNotice('');
    try {
      const values = new FormData(projectForm);
      const title = String(values.get('title') || '').trim();
      const slug = slugify(String(values.get('slug') || ''));
      if (!title || !slug) throw new Error('Add a title and a valid project slug.');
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
        tags: [...tags], live_url: safeUrl(liveValue), repo_url: safeUrl(repoValue),
        cover_image_url: coverUrl, gallery: [...galleryUrls],
        is_published: projectForm.elements.namedItem('is_published').checked,
        sort_order: Number(values.get('sort_order')) || 0
      };
      let saved;
      if (editingId) {
        const result = await client.from('projects').update(record).eq('id', editingId).select('*').single();
        if (result.error) throw result.error;
        saved = result.data;
      } else {
        const result = await client.from('projects').insert(record).select('*').single();
        if (result.error) throw result.error;
        saved = result.data;
      }
      let imageChanged = false;
      if (pendingCover) { record.cover_image_url = await uploadImage(pendingCover.file, saved.id); imageChanged = true; }
      if (pendingGallery.length) {
        const uploaded = await Promise.all(pendingGallery.map(item => uploadImage(item.file, saved.id)));
        record.gallery = [...record.gallery, ...uploaded]; imageChanged = true;
      }
      if (imageChanged) {
        const result = await client.from('projects').update({ cover_image_url: record.cover_image_url, gallery: record.gallery }).eq('id', saved.id);
        if (result.error) throw result.error;
      }
      setNotice('Project saved.');
      resetEditor();
      await loadProjects();
    } catch (error) { setNotice(`Could not save project: ${messageFrom(error)}`, true); }
    finally { setBusy(button, false); }
  });

  $('#delete-project-button').addEventListener('click', () => {
    deleteId = editingId;
    $('#delete-confirmation').hidden = !deleteId;
  });
  $('#keep-project-button').addEventListener('click', () => { deleteId = ''; $('#delete-confirmation').hidden = true; });
  $('#confirm-delete-button').addEventListener('click', async event => {
    if (!deleteId) return;
    const button = event.currentTarget;
    setBusy(button, true, 'Deleting…');
    try {
      const { error } = await client.from('projects').delete().eq('id', deleteId);
      if (error) throw error;
      setNotice('Project deleted.'); resetEditor(); await loadProjects();
    } catch (error) { setNotice(`Could not delete project: ${messageFrom(error)}`, true); }
    finally { setBusy(button, false); }
  });

  const loadSettings = async () => {
    try {
      const { data, error } = await client.from('settings').select('*').eq('id', 1).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('The settings row is missing. Run the supplied schema SQL.');
      for (const [key, value] of Object.entries(data)) {
        const field = settingsForm.elements.namedItem(key);
        if (!field) continue;
        if (field.type === 'checkbox') field.checked = Boolean(value);
        else field.value = value ?? '';
      }
    } catch (error) { setNotice(`Could not load settings: ${messageFrom(error)}`, true); }
  };
  settingsForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = settingsForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…');
    try {
      const values = new FormData(settingsForm);
      const email = String(values.get('email') || '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
      const record = { id: 1, available_for_projects: settingsForm.elements.namedItem('available_for_projects').checked };
      for (const key of ['availability_text','email','location']) record[key] = String(values.get(key) || '').trim();
      for (const key of ['github_url','linkedin_url','instagram_url','resume_url']) {
        const value = String(values.get(key) || '').trim();
        if (value && !safeUrl(value)) throw new Error(`${key.replace('_url','')} must use HTTPS.`);
        record[key] = safeUrl(value);
      }
      const { error } = await client.from('settings').update(record).eq('id', 1);
      if (error) throw error;
      setNotice('Site settings saved.');
    } catch (error) { setNotice(`Could not save settings: ${messageFrom(error)}`, true); }
    finally { setBusy(button, false); }
  });

  $('#export-button').addEventListener('click', async () => {
    const button = $('#export-button'); setBusy(button, true, 'Preparing…');
    try {
      const [projectResult, settingResult] = await Promise.all([
        client.from('projects').select('*').order('sort_order', { ascending: true }),
        client.from('settings').select('*').eq('id', 1).maybeSingle()
      ]);
      if (projectResult.error) throw projectResult.error;
      if (settingResult.error) throw settingResult.error;
      const backup = { exported_at: new Date().toISOString(), projects: projectResult.data || [], settings: settingResult.data || null };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = make('a'); link.href = url; link.download = 'kelvin-portfolio-backup.json';
      document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      setNotice('JSON backup downloaded.');
    } catch (error) { setNotice(`Export failed: ${messageFrom(error)}`, true); }
    finally { setBusy(button, false); }
  });

  document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(item => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.cms-panel').forEach(panel => { panel.hidden = panel.id !== tab.dataset.panel; });
  }));

  if (client) {
    client.auth.getSession().then(({ data, error }) => {
      if (error) { setNotice(`Could not check the existing session: ${messageFrom(error)}`, true); return; }
      if (data.session?.user) showAuthenticatedWorkspace(data.session.user);
    }).catch(error => setNotice(`Could not check the existing session: ${messageFrom(error)}`, true));
  }
})();
