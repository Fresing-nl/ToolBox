'use strict';
// Routes (task 0006): where a dropped file can go, kept in the router's own settings (not in the shared format).
// A route is a tool of the format (its id and one of its actions), a program on this PC (its path and a name) or a
// website (an https address and a name). The user's own routes are the programs and websites; a tool of the format
// needs no adding, every tool that takes the type is offered anyway. A default route is kept per type, and the type
// is the one found by content (FORMAT.md 5.3: `step`, `hpscene`, a tool's own type, or `ext:xyz`), never the name's
// extension alone: an IFC named .step is not a STEP model.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { TF } = require('./toolbox');

const MAX_OWN = 200;
const MAX_DEFAULTS = 500;
const MAX_TEXT = 200;
const MAX_PATH = 4096;
const MAX_URL = 2048;
const ROUTE_ID = /^[a-z0-9]{1,32}$/;
const SHORT = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** a type the format can name (as its typeRef): a built-in or a tool's own type, or ext:xyz */
function isTypeKey(v) {
  return typeof v === 'string' && v.length <= 100 && (/^ext:[a-z0-9]{0,16}$/.test(v) || SHORT.test(v) || TF.isToolId(v));
}

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max = MAX_TEXT) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null);

/** An https address with a host, without a user name or password in it; the address as the URL parser writes it,
    or null. Only https: a page opened from here is the user's own choice, and never a file, script or other kind. */
function websiteUrl(v) {
  if (typeof v !== 'string' || !v.trim() || v.length > MAX_URL) return null;
  let u;
  try {
    u = new URL(v.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return null;
  return u.href;
}

/** a program's path: absolute, on Windows or here (the settings file may come from either) */
function programPath(v) {
  if (typeof v !== 'string' || !v || v.length > MAX_PATH || v.includes('\0')) return null;
  return path.win32.isAbsolute(v) && /^([a-zA-Z]:[\\/]|\\\\)/.test(v) || path.posix.isAbsolute(v) ? v : null;
}

function cleanOwn(r) {
  if (!plain(r) || typeof r.id !== 'string' || !ROUTE_ID.test(r.id)) return null;
  const name = text(r.name);
  if (!name) return null;
  const types = Array.isArray(r.types) ? [...new Set(r.types.filter(isTypeKey))].slice(0, 100) : [];
  if (r.kind === 'program') {
    const p = programPath(r.path);
    return p ? { id: r.id, kind: 'program', name, path: p, types } : null;
  }
  if (r.kind === 'website') {
    const url = websiteUrl(r.url);
    return url ? { id: r.id, kind: 'website', name, url, types } : null;
  }
  return null;
}

function cleanRoute(r, ownIds) {
  if (!plain(r)) return null;
  if (r.kind === 'tool' && TF.isToolId(r.tool) && typeof r.action === 'string' && SHORT.test(r.action)) {
    return { kind: 'tool', tool: r.tool, action: r.action };
  }
  if (r.kind === 'own' && typeof r.id === 'string' && ownIds.has(r.id)) return { kind: 'own', id: r.id };
  return null;
}

/** The routes part of a settings file, whatever it holds: what can be used is kept, what is damaged is left out.
    A route whose tool or program is gone is kept (it is shown greyed, "not found"): that is not damage. */
function clean(stored) {
  const out = { own: [], defaults: {} };
  if (!plain(stored)) return out;
  const ids = new Set();
  for (const r of Array.isArray(stored.own) ? stored.own.slice(0, MAX_OWN) : []) {
    const c = cleanOwn(r);
    if (c && !ids.has(c.id)) {
      ids.add(c.id);
      out.own.push(c);
    }
  }
  if (plain(stored.defaults)) {
    for (const key of Object.keys(stored.defaults).slice(0, MAX_DEFAULTS)) {
      if (!isTypeKey(key)) continue;
      const d = stored.defaults[key];
      const route = plain(d) && cleanRoute(d.route, ids);
      if (route) out.defaults[key] = { route, typeName: text(d.typeName) };
    }
  }
  return out;
}

function newId(routes) {
  for (;;) {
    const id = crypto.randomBytes(5).toString('hex');
    if (!routes.own.some((r) => r.id === id)) return id;
  }
}

const sameProgram = (a, b) => (process.platform === 'win32' || /^[a-zA-Z]:[\\/]|^\\\\/.test(a) ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Add a program or website for a type. The same program (or address) added again is the same route, now also for
    this type. Returns the route, or null when what was given cannot be a route. */
function addOwn(routes, { kind, name, path: p, url }, type) {
  if (!isTypeKey(type)) return null;
  let route;
  if (kind === 'program') {
    const clean = programPath(p);
    if (!clean) return null;
    route = routes.own.find((r) => r.kind === 'program' && sameProgram(r.path, clean));
    if (!route) {
      route = { id: newId(routes), kind: 'program', name: text(name) || path.basename(clean).replace(/\.exe$/i, ''), path: clean, types: [] };
      routes.own.push(route);
    }
  } else if (kind === 'website') {
    const clean = websiteUrl(url);
    const label = text(name);
    if (!clean || !label) return null;
    route = routes.own.find((r) => r.kind === 'website' && r.url === clean);
    if (!route) {
      route = { id: newId(routes), kind: 'website', name: label, url: clean, types: [] };
      routes.own.push(route);
    }
  } else {
    return null;
  }
  if (!route.types.includes(type)) route.types.push(type);
  return route;
}

/** Remove a program or website, and every default that used it. */
function removeOwn(routes, id) {
  const before = routes.own.length;
  routes.own = routes.own.filter((r) => r.id !== id);
  for (const key of Object.keys(routes.defaults)) {
    const d = routes.defaults[key];
    if (d.route.kind === 'own' && d.route.id === id) delete routes.defaults[key];
  }
  return routes.own.length !== before;
}

function setDefault(routes, type, route, typeName) {
  if (!isTypeKey(type)) return false;
  const c = cleanRoute(route, new Set(routes.own.map((r) => r.id)));
  if (!c) return false;
  routes.defaults[type] = { route: c, typeName: text(typeName) };
  return true;
}

function removeDefault(routes, type) {
  if (!has(routes.defaults, type)) return false;
  delete routes.defaults[type];
  return true;
}

function getDefault(routes, type) {
  return has(routes.defaults, type) ? routes.defaults[type] : null;
}

/** a choice's key: tool:<id>:<action> or own:<id> */
function keyOf(route) {
  return route.kind === 'tool' ? 'tool:' + route.tool + ':' + route.action : 'own:' + route.id;
}

function routeOf(key) {
  const m = /^tool:([^:]+):([^:]+)$/.exec(key) || /^own:([a-z0-9]+)$/.exec(key);
  if (!m) return null;
  return m.length === 3 ? { kind: 'tool', tool: m[1], action: m[2] } : { kind: 'own', id: m[1] };
}

function programFound(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

/** One choice as the popup and Routes… show it. tools: the folder's tools as RouterFolder.tools() gives them. */
function describe(routes, route, tools, type) {
  if (route.kind === 'tool') {
    const tool = tools.find((t) => t.id === route.tool);
    const action = tool && tool.actions.find((a) => a.id === route.action);
    const takes = !!action && (type === undefined || action.accepts.includes(type));
    return {
      key: keyOf(route), kind: 'tool', tool: route.tool, action: route.action,
      name: tool ? tool.name : route.tool, actionLabel: action ? action.label : null, open: !!(tool && tool.open), found: takes,
    };
  }
  const own = routes.own.find((r) => r.id === route.id);
  if (!own) return null;
  const out = { key: keyOf(route), kind: own.kind, id: own.id, name: own.name };
  if (own.kind === 'program') Object.assign(out, { path: own.path, found: programFound(own.path) });
  else Object.assign(out, { url: own.url, found: true });
  return out;
}

/** The popup's choices for a type, in the task's order: the format's tools that take it, by name (one choice per
    action that takes it, in the manifest's order), the user's own routes for it, and a default that is not among them (a tool that is gone: greyed). */
function choices(routes, tools, type) {
  const out = [];
  const byName = tools.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)) || (a.id < b.id ? -1 : 1));
  for (const tool of byName) {
    const acts = tool.actions.filter((a) => a.accepts.includes(type));
    for (const a of acts) {
      out.push(Object.assign(describe(routes, { kind: 'tool', tool: tool.id, action: a.id }, tools, type), { several: acts.length > 1 }));
    }
  }
  for (const own of routes.own) if (own.types.includes(type)) out.push(describe(routes, { kind: 'own', id: own.id }, tools, type));
  const d = getDefault(routes, type);
  if (d && !out.some((c) => c.key === keyOf(d.route))) {
    const c = describe(routes, d.route, tools, type);
    if (c) out.push(Object.assign(c, { found: false }));
  }
  return out;
}

/** Routes… : the defaults and the user's own routes, each as it is now (found or not). */
function overview(routes, tools) {
  return {
    defaults: Object.keys(routes.defaults).sort().map((type) => {
      const d = routes.defaults[type];
      return { type, typeName: d.typeName, choice: describe(routes, d.route, tools, type) };
    }),
    own: routes.own.map((r) => Object.assign(describe(routes, { kind: 'own', id: r.id }, tools), { types: r.types.slice() })),
  };
}

module.exports = {
  isTypeKey, websiteUrl, programPath, clean, addOwn, removeOwn, setDefault, removeDefault, getDefault, keyOf, routeOf,
  describe, choices, overview,
};
