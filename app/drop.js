'use strict';
// The drop window: shows the name and size of what is dropped on it (or chosen with a click), then what the app
// found: its type by content and the tools that take it (task 0005). Then it asks where the file opens – the popup,
// Add a route…, Routes… – and says where it went (task 0006). Every text comes from the language file; the page
// never names a path, the app keeps them.
(function () {
  const fmt = window.ToolboxFormat;
  const tb = window.toolbox;
  const $ = (id) => document.getElementById(id);
  let t = (key) => key;
  let locale = 'en';
  let shown = null;
  let seen = null;       // what the app said about the file shown
  let folder = null;     // the Toolbox folder's state
  let result = null;     // where the file went: the app's answer to a hand-over
  let pending = false;   // a hand-over is under way
  let panel = null;      // 'choose' · 'add' · 'routes' · null (the drop zone)
  let view = null;       // the popup's choices, as the app gave them
  let change = false;    // the popup was opened with Change
  let picked = null;     // the key of the choice marked in the popup
  let programList = [];  // the "Open with" list shown in Add a route
  let programIndex = -1;
  // the keys the popup answers to (key names, not texts)
  const ESC = 'Escape', ENTER = 'Enter', UP = 'ArrowUp', DOWN = 'ArrowDown', HOME = 'Home', END = 'End'; // not shown

  async function loadTexts() {
    const answer = await tb.texts();
    const texts = answer.texts;
    locale = answer.locale;
    t = (key, vars) => fmt.fill(Object.prototype.hasOwnProperty.call(texts, key) ? texts[key] : key, vars);
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    document.title = t('drop.title');
    document.documentElement.lang = locale;
    if (shown) show(shown);
    showFolder();
    if (panel === 'choose' && view) showChoose(view, false);
    if (panel === 'routes') openRoutes();
  }

  async function loadFolder() {
    folder = await tb.folder();
    showFolder();
  }

  /** one line when the Toolbox folder cannot be used; nothing when it can */
  function showFolder() {
    const el = $('folder');
    const f = folder;
    let text = '';
    if (f && f.state === 'newer') text = t('folder.newer', { path: f.path, version: f.version || '?', mine: f.mine });
    else if (f && f.state === 'busy') text = t('folder.busy', { path: f.path });
    else if (f && (f.state === 'not-toolbox' || f.state === 'not-a-folder')) text = t('folder.not-toolbox', { path: f.path });
    else if (f && f.state === 'error') text = t('folder.error', { path: f.path });
    el.textContent = text;
    el.hidden = !text;
  }

  function list(names) {
    try {
      return new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);
    } catch {
      return names.join(', ');
    }
  }

  /** a type as the user reads it: its name, else ".xyz files" */
  function typeText(typeName, type) {
    if (typeName) return typeName;
    const ext = typeof type === 'string' && type.startsWith('ext:') ? type.slice(4) : '';
    return ext ? t('type.ext', { ext: '.' + ext }) : t('type.no-ext');
  }

  function showSeen() {
    const s = seen;
    $('type').textContent = '';
    $('typenote').textContent = '';
    $('tools').textContent = '';
    if (!s || !shown || shown[0].folder) return;
    if (s.kind === 'no-path') {
      $('type').textContent = t('drop.no-path');
      return;
    }
    if (s.kind !== 'file') {
      $('type').textContent = t('drop.unreadable');
      return;
    }
    if (s.busy) {
      $('type').textContent = t('drop.busy');
      return;
    }
    if (s.typeName) $('type').textContent = t('drop.type', { type: s.typeName });
    else if (s.ext) $('type').textContent = t('drop.type-unknown', { ext: s.ext });
    else $('type').textContent = t('drop.type-unknown-none');
    if (s.note && s.note.kind === 'content') $('typenote').textContent = t('drop.note-content', { type: s.note.typeName, ext: s.ext || '–' });
    else if (s.note) $('typenote').textContent = t('drop.note-name', { type: s.note.typeName, ext: s.ext });
    if (s.folder && s.folder.state === 'ok') {
      $('tools').textContent = s.tools.length ? t('drop.tools', { tools: list(s.tools.map((x) => x.name)) }) : t('drop.no-tools');
    }
  }

  /** where the file went, in one line with Change; for a website also the file to drag into the page */
  function showResult() {
    const r = result;
    const line = $('result');
    $('dragbox').hidden = true;
    line.classList.remove('failed');
    if (pending) {
      line.hidden = false;
      $('result-text').textContent = t('open.sending');
      $('change').hidden = true;
      line.querySelector('.sep').hidden = true;
      return;
    }
    line.hidden = !r;
    if (!r) return;
    let text;
    if (r.ok && r.kind === 'tool') text = t('open.sent', { name: r.name });
    else if (r.ok && r.kind === 'program') text = t('open.opened', { name: r.name });
    else if (r.ok) text = t('open.website', { name: r.name });
    else if (r.code === 'not-found') text = t('open.failed-not-found', { name: r.name || '' });
    else if (r.code === 'bad-name') text = t('open.failed-name');
    else if (r.code === 'not-complete') text = t('open.failed-busy');
    else if (r.kind === 'tool') text = t('open.failed-tool', { name: r.name });
    else if (r.kind === 'program' && r.code === 'EACCES') text = t('open.failed-program-rights', { name: r.name });
    else if (r.kind === 'program') text = t('open.failed-program', { name: r.name });
    else text = t('open.failed-website');
    $('result-text').textContent = text;
    line.classList.toggle('failed', !r.ok);
    $('change').hidden = false;
    line.querySelector('.sep').hidden = false;
    if (r.ok && r.kind === 'website' && shown) {
      $('drag-name').textContent = shown[0].name;
      $('dragbox').hidden = false;
    }
  }

  function show(files) {
    shown = files;
    const first = files[0];
    $('hint').hidden = true;
    $('file').hidden = false;
    if (first.folder) {
      $('name').textContent = t('drop.folder', { name: first.name });
      $('size').textContent = '';
    } else {
      $('name').textContent = first.name;
      $('size').textContent = fmt.formatSize(first.size, t, locale);
    }
    $('more').textContent = files.length > 1 ? t('drop.more', { count: files.length - 1 }) : '';
    showSeen();
    showResult();
  }

  async function take(files) {
    if (!files.length) return;
    seen = null;
    result = null;
    pending = false;
    closePanel();
    show(files);
    const answer = await tb.dropped(files);
    if (shown !== files) return;              // another file came meanwhile
    seen = answer;
    if (answer && answer.folder) {
      folder = answer.folder;
      showFolder();
    }
    showSeen();
    if (answer && answer.opened) {
      result = answer.opened;
      showResult();
    } else if (answer && answer.choose) {
      change = false;
      showChoose(answer.choose, true);
    }
  }

  // ---------------------------------------------------------------- panels
  function openPanel(name) {
    for (const p of ['choose', 'add', 'routes']) $(p).hidden = p !== name;
    panel = name;
    document.body.classList.toggle('panel-open', !!name);
  }

  function closePanel() {
    openPanel(null);
  }

  function option(id, text, detail, extra) {
    const li = document.createElement('li');
    li.setAttribute('role', 'option');
    li.id = id;
    const main = document.createElement('span');
    main.textContent = text;
    li.appendChild(main);
    if (detail) {
      const d = document.createElement('span');
      d.className = 'detail';
      d.textContent = detail;
      li.appendChild(d);
    }
    if (extra) li.classList.add(extra);
    return li;
  }

  /** the popup: the choices, Add a route…, and "Always use this for <type>" */
  function showChoose(v, fresh) {
    view = v;
    if (fresh) picked = v.marked;
    openPanel('choose');
    $('choose-title').textContent = t('choose.title', { name: v.name });
    $('choose-type').textContent = v.typeName ? t('drop.type', { type: v.typeName }) : t('drop.type-unknown', { ext: v.ext || '–' });
    $('always-label').textContent = t('choose.always', { type: typeText(v.typeName, v.type) });
    if (fresh) $('always').checked = !!v.always;
    const ul = $('choices');
    ul.textContent = '';
    v.choices.forEach((c, i) => {
      let label = c.name;
      let detail;
      if (c.kind === 'tool') {
        if (c.several && c.actionLabel) label = t('choose.tool-action', { tool: c.name, action: c.actionLabel });
        detail = c.open ? t('choose.tool-running') : t('choose.tool');
      } else {
        detail = c.kind === 'program' ? c.path : c.url;
      }
      if (!c.found) detail = t('choose.not-found') + (detail ? ' · ' + detail : '');
      const li = option('choice-' + i, label, detail, c.found ? null : 'gone');
      li.dataset.key = c.key;
      ul.appendChild(li);
    });
    const add = option('choice-add', t('choose.add'), null, 'add');
    add.dataset.key = '+add';
    ul.appendChild(add);
    $('choose-none').hidden = v.choices.some((c) => c.found);
    if (!picked || ![...ul.children].some((li) => li.dataset.key === picked)) picked = ul.children[0].dataset.key;
    mark();
    ul.focus();
  }

  function mark() {
    const ul = $('choices');
    for (const li of ul.children) {
      const on = li.dataset.key === picked;
      li.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) {
        ul.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      }
    }
    const c = view && view.choices.find((x) => x.key === picked);
    $('choose-open').disabled = !(picked === '+add' || (c && c.found));
  }

  function move(step) {
    const items = [...$('choices').children];
    const i = items.findIndex((li) => li.dataset.key === picked);
    const next = items[Math.max(0, Math.min(items.length - 1, i + step))];
    picked = next.dataset.key;
    mark();
  }

  async function confirmChoice() {
    if (panel !== 'choose' || !view) return;
    if (picked === '+add') {
      openAdd();
      return;
    }
    const c = view.choices.find((x) => x.key === picked);
    if (!c || !c.found) return;
    const v = view;
    closePanel();
    pending = true;
    showResult();
    const r = await tb.open(v.file, picked, $('always').checked, change);
    pending = false;
    if (!seen || seen.current !== v.file) return;       // another file came meanwhile
    result = r;
    showResult();
  }

  async function changeChoice() {
    if (!seen || !seen.current) return;
    const v = await tb.change(seen.current);
    if (!v) return;
    change = true;
    showChoose(v, true);
  }

  // ---------------------------------------------------------------- Add a route…
  async function openAdd() {
    const v = view;
    openPanel('add');
    $('add-title').textContent = t('add.title', { type: typeText(v.typeName, v.type) });
    $('browse-error').textContent = '';
    $('site-error').textContent = '';
    $('site-name').value = '';
    $('site-url').value = '';
    programList = [];
    programIndex = -1;
    $('programs').textContent = '';
    $('programs').hidden = true;
    $('programs-note').hidden = false;
    $('programs-note').textContent = t('add.programs-looking');
    $('browse').focus();
    const answer = await tb.programs(v.file);
    if (panel !== 'add' || view !== v) return;
    if (!answer || !answer.windows) {
      $('programs-note').hidden = true;
      return;
    }
    programList = answer.list;
    if (answer.failed) {
      $('programs-note').textContent = t('add.programs-failed');
      return;
    }
    if (!programList.length) {
      $('programs-note').textContent = t('add.programs-none', { ext: v.ext || '–' });
      return;
    }
    $('programs-note').hidden = true;
    const ul = $('programs');
    programList.forEach((p, i) => {
      const li = option('program-' + i, p.name, p.path);
      li.dataset.index = String(i);
      ul.appendChild(li);
    });
    ul.hidden = false;
    programIndex = 0;
    markProgram();
  }

  function markProgram() {
    const ul = $('programs');
    for (const li of ul.children) {
      const on = Number(li.dataset.index) === programIndex;
      li.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) {
        ul.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  /** after a route is added: back to the popup, the new route marked */
  function added(answer, errorEl) {
    if (!answer) return;
    if (answer.error) {
      errorEl.textContent = t({ url: 'add.error-url', name: 'add.error-name', 'not-exe': 'add.not-exe' }[answer.error] || 'add.not-exe');
      return;
    }
    picked = answer.marked;
    showChoose(answer, false);
  }

  async function addProgram(index) {
    if (index < 0 || index >= programList.length) return;
    added(await tb.addProgram(view.file, index), $('browse-error'));
  }

  async function browse() {
    $('browse-error').textContent = '';
    added(await tb.browse(view.file), $('browse-error'));
  }

  async function addWebsite() {
    $('site-error').textContent = '';
    const name = $('site-name').value.trim();
    const url = $('site-url').value.trim();
    if (!name) {
      $('site-error').textContent = t('add.error-name');
      $('site-name').focus();
      return;
    }
    added(await tb.addWebsite(view.file, name, url), $('site-error'));
  }

  // ---------------------------------------------------------------- Routes…
  function routeLine(c) {
    if (!c) return { label: '', detail: '', found: false };
    let label = c.name;
    let detail = '';
    if (c.kind === 'tool') {
      if (c.actionLabel) label = t('choose.tool-action', { tool: c.name, action: c.actionLabel });
      detail = t('choose.tool');
    } else detail = c.kind === 'program' ? c.path : c.url;
    if (!c.found) detail = t('choose.not-found') + (detail ? ' · ' + detail : '');
    return { label, detail, found: c.found };
  }

  function routeItem(id, label, detail, found, onRemove) {
    const li = document.createElement('li');
    li.id = id;
    if (!found) li.classList.add('gone');
    const what = document.createElement('span');
    what.className = 'what';
    what.textContent = label;
    if (detail) {
      const d = document.createElement('span');
      d.className = 'detail';
      d.textContent = detail;
      what.appendChild(d);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t('routes.remove');
    b.addEventListener('click', onRemove);
    li.append(what, b);
    return li;
  }

  function showRoutes(o) {
    openPanel('routes');
    const defaults = $('defaults');
    defaults.textContent = '';
    o.defaults.forEach((d, i) => {
      const r = routeLine(d.choice);
      const label = t('routes.default-line', { type: typeName(d.type, o), route: r.label });
      defaults.appendChild(routeItem('default-' + i, label, r.detail, r.found, async () => showRoutes(await tb.removeDefault(d.type))));
    });
    $('defaults-none').hidden = o.defaults.length > 0;
    const own = $('own');
    own.textContent = '';
    o.own.forEach((c, i) => {
      const r = routeLine(c);
      const detail = r.detail + (c.types.length ? ' · ' + t('routes.for', { types: list(c.types.map((x) => typeName(x, o))) }) : '');
      own.appendChild(routeItem('own-' + i, r.label, detail, r.found, async () => showRoutes(await tb.removeOwn(c.id))));
    });
    $('own-none').hidden = o.own.length > 0;
    $('routes-close').focus();
  }

  /** a type's name for Routes…: the one the app knows, else the one kept with a default, else ".xyz files" */
  function typeName(type, o) {
    const d = o.defaults.find((y) => y.type === type && y.typeName);
    return (Object.prototype.hasOwnProperty.call(o.typeNames, type) && o.typeNames[type]) || (d && d.typeName) || typeText(null, type);
  }

  async function openRoutes() {
    showRoutes(await tb.routes());
  }

  function closeRoutes() {
    closePanel();
  }

  // ---------------------------------------------------------------- the drop zone and the keys
  function filesOf(dataTransfer) {
    const out = [];
    const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
    Array.from(dataTransfer.files || []).forEach((file, i) => {
      let isFolder = false;
      const item = items.filter((it) => it.kind === 'file')[i];
      const entry = item && item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
      if (entry && entry.isDirectory) isFolder = true;
      out.push({ name: file.name, size: file.size, folder: isFolder });
    });
    return out;
  }

  const zone = $('zone');
  const pick = $('pick');
  let dragging = false;   // a file dragged out of this window is not a drop on it
  window.addEventListener('dragover', (event) => {
    event.preventDefault();
    if (dragging) return;
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    zone.classList.add('over');
  });
  window.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget) zone.classList.remove('over');
  });
  window.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('over');
    if (dragging) return;
    take(event.dataTransfer ? filesOf(event.dataTransfer) : []);
  });
  zone.addEventListener('click', (event) => {
    if (event.target === pick || event.target.closest('#result, #dragbox')) return;
    pick.click();
  });
  pick.addEventListener('change', () => {
    take(Array.from(pick.files || []).map((file) => ({ name: file.name, size: file.size, folder: false })));
    pick.value = '';
  });

  $('change').addEventListener('click', (event) => {
    event.stopPropagation();
    changeChoice();
  });
  $('drag').addEventListener('dragstart', (event) => {
    event.preventDefault();
    if (!seen || !seen.current) return;
    dragging = true;
    setTimeout(() => { dragging = false; }, 1000);
    tb.drag(seen.current);
  });

  const choices = $('choices');
  choices.addEventListener('click', (event) => {
    const li = event.target.closest('[role="option"]');
    if (!li) return;
    picked = li.dataset.key;
    mark();
    if (picked === '+add') openAdd();
  });
  choices.addEventListener('dblclick', (event) => {
    if (event.target.closest('[role="option"]')) confirmChoice();
  });
  $('choose-open').addEventListener('click', confirmChoice);
  $('choose-cancel').addEventListener('click', closePanel);

  const programsEl = $('programs');
  programsEl.addEventListener('click', (event) => {
    const li = event.target.closest('[role="option"]');
    if (!li) return;
    programIndex = Number(li.dataset.index);
    markProgram();
    addProgram(programIndex);
  });
  $('browse').addEventListener('click', browse);
  $('site-add').addEventListener('click', addWebsite);
  $('add-back').addEventListener('click', () => showChoose(view, false));
  $('routes-close').addEventListener('click', closeRoutes);

  document.addEventListener('keydown', (event) => {
    if (!panel) return;
    const key = event.key;
    if (key === ESC) {
      event.preventDefault();
      if (panel === 'add') showChoose(view, false);
      else closePanel();
      return;
    }
    if (panel === 'choose') {
      if (document.activeElement === choices && (key === DOWN || key === UP)) {
        event.preventDefault();
        move(key === DOWN ? 1 : -1);
      } else if (document.activeElement === choices && (key === HOME || key === END)) {
        event.preventDefault();
        move(key === HOME ? -1e6 : 1e6);
      } else if (key === ENTER && !(document.activeElement instanceof HTMLButtonElement)) {
        event.preventDefault();
        confirmChoice();
      }
    } else if (panel === 'add') {
      if (document.activeElement === programsEl && (key === DOWN || key === UP)) {
        event.preventDefault();
        programIndex = Math.max(0, Math.min(programList.length - 1, programIndex + (key === DOWN ? 1 : -1)));
        markProgram();
      } else if (key === ENTER && document.activeElement === programsEl) {
        event.preventDefault();
        addProgram(programIndex);
      } else if (key === ENTER && (document.activeElement === $('site-name') || document.activeElement === $('site-url'))) {
        event.preventDefault();
        addWebsite();
      }
    }
  });

  tb.onTextsChanged(loadTexts);
  tb.onFolderChanged(loadFolder);
  tb.onShowRoutes(openRoutes);
  loadTexts();
  loadFolder();
})();
