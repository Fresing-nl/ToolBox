'use strict';
// The window's own page (task 0014): the bar (the Ft mark, Tools, a tab per open tool, +, Settings), the Tools page
// and Settings. The web tools themselves are views of their own laid over this page below the bar (window.js).
// Every colour comes from the profile; every word from the language file; every state is written, never shown by
// colour alone.
(function () {
  const fmt = window.ToolboxFormat;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls.split('.').join(' ');      // 'card.tile' gives class="card tile"
    if (text !== undefined) e.textContent = text;
    return e;
  };
  let t = (key) => key;
  let v = null;          // the window's view: texts, profile, tabs, settings
  let live = null;       // the Tools page's live part: states, folder, routes

  const SVG = 'http://www.w3.org/2000/svg';
  function icon(d, size = 16) {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 16 16');
    s.setAttribute('width', size);
    s.setAttribute('height', size);
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.4');
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }
  const PROGRAM = 'M1.5 3.5h13v10h-13zM1.5 6h13';
  const WEBSITE = 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM1.5 8h13M8 1.5c-2 2-2 11 0 13M8 1.5c2 2 2 11 0 13';
  const CLOSE = 'M4 4l8 8M12 4l-8 8';

  /** a tool's mark: its icon, or a grey placeholder (no mark of its own yet – none is drawn here) */
  function toolIcon(tool, cls) {
    if (tool && tool.icon) {
      const img = el('img', cls);
      img.src = tool.icon;
      img.alt = '';
      return img;
    }
    return el('span', cls + '.ph');
  }

  // ---------------------------------------------------------------- the look, from the profile
  function applyLook() {
    const p = v.profile;
    const root = document.documentElement.style;
    if (p) {
      const c = p.colours;
      for (const [k, x] of Object.entries(c)) root.setProperty('--' + k.replace('_', '-'), x);
      document.body.classList.toggle('plex', p.fonts.text !== 'system');
      document.body.classList.toggle('plex-mono', p.fonts.labels !== 'system');
      $('mark').src = p.mark;
      $('title').textContent = p.title;
      document.title = p.title;
    } else {
      $('mark').hidden = true;
      document.title = t('window.title');
      $('title').textContent = t('window.title');
    }
    root.setProperty('--bar-h', v.bar + 'px');
    root.setProperty('--caption', v.caption + 'px');
  }

  // ---------------------------------------------------------------- the bar
  function bar() {
    const box = $('tool-tabs');
    box.textContent = '';
    const tools = v.profile ? v.profile.tools : [];
    for (const tab of v.tabs) {
      const tool = tools.find((x) => x.id === tab.id) || { name: tab.id };
      const b = el('button', 'tab.tool' + (v.active === tab.id ? '.here' : ''));
      b.type = 'button';
      b.id = 'tab-' + tab.id;
      b.dataset.tool = tab.id;
      b.append(toolIcon(tool, 'ic'), el('span', 'name', tool.name));
      const x = el('span', 'x');
      x.setAttribute('role', 'button');
      x.title = t('window.close-tab', { name: tool.name });
      x.appendChild(icon(CLOSE, 12));
      x.addEventListener('click', (event) => {
        event.stopPropagation();
        window.tb.closeTab(tab.id);
      });
      b.appendChild(x);
      b.addEventListener('click', () => window.tb.select(tab.id));
      b.addEventListener('auxclick', (event) => {
        if (event.button === 1) window.tb.closeTab(tab.id);
      });
      box.appendChild(b);
    }
    $('tab-tools').classList.toggle('here', v.active === 'tools');
    $('settings-btn').classList.toggle('on', v.active === 'settings');
    $('page-tools').hidden = v.active !== 'tools';
    $('page-settings').hidden = v.active !== 'settings';
  }

  // ---------------------------------------------------------------- Tools
  const STATE_CLASS = { open: 'on', running: 'on', ready: 'off', installed: 'off', missing: 'off', coming: 'off' };
  const STATE_TEXT = {
    open: 'window.state.open', running: 'window.state.running', ready: 'window.state.ready',
    installed: 'window.state.installed', missing: 'window.state.missing', coming: 'window.state.coming',
  };
  const KIND_TEXT = { web: 'window.kind.web', program: 'window.kind.program' };
  const ROUTE_TEXT = { program: 'window.route.program', website: 'window.route.website' };
  const COLOUR_TEXT = {
    bar: 'settings.colour.bar', ground: 'settings.colour.ground', surface: 'settings.colour.surface', text: 'settings.colour.text',
    muted: 'settings.colour.muted', line: 'settings.colour.line', accent: 'settings.colour.accent', accent_dark: 'settings.colour.accent_dark',
  };

  function tools() {
    const p = v.profile;
    $('tools-kicker').textContent = p ? t('window.tools-kicker', { name: p.name }) : '';
    $('profile-broken').hidden = !v.profileBroken;
    const grid = $('grid');
    grid.textContent = '';
    for (const tool of (p ? p.tools : [])) {
      const state = (live && live.states[tool.id]) || (tool.state === 'coming' ? 'coming' : tool.kind === 'web' ? 'ready' : 'installed');
      const card = el('article', 'card.tile' + (state === 'coming' ? '.later' : '') + (state === 'open' ? '.chosen' : ''));
      card.id = 'tile-' + tool.id;
      card.dataset.state = state;
      const top = el('div', 'top');
      const words = el('div');
      words.append(el('h3', null, tool.name), el('p', null, tool.line));
      top.append(toolIcon(tool, 'ticon'), words);
      const foot = el('div', 'foot');
      const st = el('span', 'state.' + STATE_CLASS[state], t(STATE_TEXT[state]));
      st.id = 'state-' + tool.id;
      foot.appendChild(st);
      const right = el('span', 'acts');
      right.appendChild(el('span', 'tag', t(KIND_TEXT[tool.kind])));
      let action = null;
      if (tool.kind === 'web' && state !== 'coming') {
        action = el('button', 'btn.sm' + (state === 'ready' ? '.primary' : ''), t(state === 'open' ? 'window.show' : 'window.open'));
        action.addEventListener('click', () => window.tb.openTool(tool.id));
      } else if (state === 'missing' && tool.download) {
        action = el('button', 'btn.sm', t('window.get-it'));
        action.addEventListener('click', () => window.tb.getIt(tool.id));
      }
      if (action) {
        action.type = 'button';
        action.id = 'act-' + tool.id;
        right.appendChild(action);
      }
      foot.appendChild(right);
      card.append(top, foot);
      grid.appendChild(card);
    }
    ownRoutes();
    folder();
  }

  function typeName(type, o) {
    const d = o.defaults.find((y) => y.type === type && y.typeName);
    if (Object.prototype.hasOwnProperty.call(o.typeNames, type) && o.typeNames[type]) return o.typeNames[type];
    if (d && d.typeName) return d.typeName;
    const ext = typeof type === 'string' && type.startsWith('ext:') ? type.slice(4) : '';
    return ext ? t('type.ext', { ext: '.' + ext }) : t('type.no-ext');
  }

  function list(names) {
    try {
      return new Intl.ListFormat(v.locale, { type: 'conjunction' }).format(names);
    } catch {
      return names.join(', ');
    }
  }

  function ownRoutes() {
    const section = $('own-routes');
    section.hidden = !!(v.profile && v.profile.ownRoutes === false);
    const box = $('routes');
    box.textContent = '';
    const o = live && live.routes;
    const own = o ? o.own : [];
    for (const r of own) {
      const card = el('div', 'card.route' + (r.found ? '' : '.gone'));
      const ph = el('span', 'ph.' + r.kind);
      ph.appendChild(icon(r.kind === 'program' ? PROGRAM : WEBSITE));
      const words = el('div', 'words');
      let line = t(ROUTE_TEXT[r.kind]);
      if (r.types.length) line += ' · ' + t('routes.for', { types: list(r.types.map((x) => typeName(x, o))) });
      if (!r.found) line = t('choose.not-found') + ' · ' + line;
      words.append(el('b', null, r.name), el('span', null, line));
      card.append(ph, words);
      box.appendChild(card);
    }
    $('routes-none').hidden = own.length > 0 || !o;
  }

  function folder() {
    const f = live && live.folder;
    $('folder-kicker').textContent = t('window.folder-kicker', { version: f ? f.mine : '' });
    $('folder-path').textContent = f ? f.path : '';
    $('folder-count').textContent = f ? '· ' + t('window.folder-count', { count: f.tools }) : '';
    const line = $('folder-state');
    const words = {
      newer: 'folder.newer', busy: 'folder.busy', 'not-toolbox': 'folder.not-toolbox', 'not-a-folder': 'folder.not-toolbox',
      error: 'folder.error', gone: 'folder.error',
    };
    const key = f && words[f.state];
    line.hidden = !key;
    line.textContent = key ? t(key, { path: f.path, version: f.version, mine: f.mine }) : '';
  }

  // ---------------------------------------------------------------- Settings
  function settings() {
    for (const b of document.querySelectorAll('.nav > [data-page]')) b.classList.toggle('on', b.dataset.page === v.page);
    for (const part of ['general', 'routes', 'profile', 'about']) $('set-' + part).hidden = v.page !== part;
    const lang = $('language');
    lang.textContent = '';
    for (const l of v.settings.languages) {
      const o = el('option', null, l.name);
      o.value = l.code;
      o.selected = l.code === v.settings.language;
      lang.appendChild(o);
    }
    $('start-with-windows').checked = v.settings.startWithWindows;
    $('keep-running').checked = v.settings.keepRunning;
    profilePart();
    $('about-version').textContent = t('about.message', { version: v.version });
    $('about-detail').textContent = t('about.detail');
    if (v.page === 'routes') routesPart();
  }

  function profilePart() {
    const p = v.profile;
    if (!p) return;
    $('profile-note').textContent = t('settings.profile-note', { name: p.name });
    const nameLine = $('p-name-line');
    nameLine.textContent = '';
    nameLine.append(el('b', null, p.name), ' · ', el('code', null, p.id));
    $('p-title').textContent = p.title;
    $('p-mark').src = p.mark;
    $('p-logo-box').hidden = !p.logo;
    if (p.logo) $('p-logo').src = p.logo;
    const font = (f) => (f === 'system' ? t('settings.font-system') : f);
    $('p-fonts').textContent = font(p.fonts.text) + ' · ' + font(p.fonts.labels);
    const sw = $('p-colours');
    sw.textContent = '';
    for (const [k, x] of Object.entries(p.colours)) {
      const d = el('div');
      const chip = el('i');
      chip.style.background = x;
      d.append(chip, el('span', null, t(COLOUR_TEXT[k])), el('code', null, x));
      sw.appendChild(d);
    }
    const body = $('p-tools');
    body.textContent = '';
    p.tools.forEach((tool, i) => {
      const tr = el('tr');
      tr.appendChild(el('td', 'n', String(i + 1)));
      const ic = el('td', 'ic');
      ic.appendChild(toolIcon(tool, 'ticon'));
      tr.appendChild(ic);
      const name = el('td');
      name.appendChild(el('b', null, tool.name));
      tr.appendChild(name);
      const kind = el('td');
      kind.appendChild(el('span', 'tag', t(KIND_TEXT[tool.kind])));
      tr.appendChild(kind);
      const where = tool.state === 'coming' ? t(STATE_TEXT.coming) : tool.kind === 'web' ? tool.url : t('settings.from-manifest', { id: tool.id });
      const td = el('td');
      td.appendChild(el('code', null, where));
      tr.appendChild(td);
      const folderTag = el('td');
      if (tool.toolboxFolder) folderTag.appendChild(el('span', 'tag.green', t('settings.toolbox-folder')));
      tr.appendChild(folderTag);
      body.appendChild(tr);
    });
    $('p-own').hidden = !p.ownRoutes;
  }

  function routeLine(c) {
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
    const li = el('li', found ? '' : 'gone');
    li.id = id;
    const what = el('span', 'what', label);
    if (detail) what.appendChild(el('span', 'detail', detail));
    const b = el('button', 'btn.sm', t('routes.remove'));
    b.type = 'button';
    b.addEventListener('click', onRemove);
    li.append(what, b);
    return li;
  }

  async function routesPart(o) {
    if (!o) o = await window.tb.routes();
    if (!o) return;
    const defaults = $('defaults');
    defaults.textContent = '';
    o.defaults.forEach((d, i) => {
      const r = routeLine(d.choice);
      const label = t('routes.default-line', { type: typeName(d.type, o), route: r.label });
      defaults.appendChild(routeItem('default-' + i, label, r.detail, r.found, async () => routesPart(await window.tb.removeDefault(d.type))));
    });
    $('defaults-none').hidden = o.defaults.length > 0;
    const own = $('own');
    own.textContent = '';
    o.own.forEach((c, i) => {
      const r = routeLine(c);
      const detail = r.detail + (c.types.length ? ' · ' + t('routes.for', { types: list(c.types.map((x) => typeName(x, o))) }) : '');
      own.appendChild(routeItem('own-' + i, r.label, detail, r.found, async () => routesPart(await window.tb.removeOwn(c.id))));
    });
    $('own-none').hidden = o.own.length > 0;
  }

  // ---------------------------------------------------------------- loading and changes
  async function load() {
    v = await window.tb.view();
    const texts = v.texts;
    t = (key, vars) => fmt.fill(Object.prototype.hasOwnProperty.call(texts, key) ? texts[key] : key, vars);
    document.documentElement.lang = v.locale;
    for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = t(e.dataset.i18n);
    for (const e of document.querySelectorAll('[data-i18n-title]')) {
      e.title = t(e.dataset.i18nTitle);
      e.setAttribute('aria-label', e.title);
    }
    applyLook();
    bar();
    tools();
    settings();
    document.body.dataset.ready = 'true';
    if (v.active === 'tools') {
      live = await window.tb.tools();
      tools();
    }
  }

  $('tab-tools').addEventListener('click', () => window.tb.select('tools'));
  $('settings-btn').addEventListener('click', () => window.tb.select('settings'));
  $('add').addEventListener('click', () => {
    const r = $('add').getBoundingClientRect();
    window.tb.addMenu(r.left, r.bottom);
  });
  $('routes-settings').addEventListener('click', () => window.tb.settingsPage('routes'));
  $('open-folder').addEventListener('click', () => window.tb.openFolder());
  $('open-drop').addEventListener('click', () => window.tb.openDrop());
  for (const b of document.querySelectorAll('.nav > [data-page]')) b.addEventListener('click', () => window.tb.settingsPage(b.dataset.page));
  $('language').addEventListener('change', () => window.tb.set('language', $('language').value));
  $('start-with-windows').addEventListener('change', () => window.tb.set('startWithWindows', $('start-with-windows').checked));
  $('keep-running').addEventListener('change', () => window.tb.set('keepRunning', $('keep-running').checked));
  // a file dropped on the window's own page must not replace it (drops come with task 0016)
  for (const type of ['dragover', 'drop']) document.addEventListener(type, (event) => event.preventDefault());
  window.tb.onChanged(load);
  load();
})();
