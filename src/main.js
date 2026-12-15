'use strict';
/*
 * MiniHA - borderless, phone-sized desktop window for a Home Assistant dashboard.
 * Copyright (c) 2026 AlexZ1402 - MIT License.
 *
 * Window layout (all inside one transparent, frameless BrowserWindow):
 *   shell.html  draws the rounded "phone" body: status bar (clock, buttons, drag area),
 *               bezel, home indicator, settings and error panels.
 *   view        a WebContentsView with rounded corners that shows Home Assistant,
 *               positioned inside the phone's "screen" area.
 */
const { app, BrowserWindow, WebContentsView, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const os = require('node:os');
const { execFile } = require('node:child_process');

// Native Wayland by default (Electron's X11 path fails on some Wayland desktops).
// "--x11" forces X11/XWayland, where always-on-top and window position work natively.
const FORCE_X11 = process.argv.includes('--x11');
if (FORCE_X11) app.commandLine.appendSwitch('ozone-platform', 'x11');
const ON_WAYLAND = process.platform === 'linux' && !FORCE_X11 &&
  (process.env.XDG_SESSION_TYPE === 'wayland' || !!process.env.WAYLAND_DISPLAY);
const ON_KDE = /kde/i.test(process.env.XDG_CURRENT_DESKTOP || '');
app.setName('MiniHA');
const DISPLAY_VERSION = require('../package.json').displayVersion || app.getVersion();

/* ---------- layout (logical px, must match shell.html) ---------- */
const RATIO = 9 / 19.5;      // smartphone proportions (width / height)
const BASE_W = 390;
const BEZEL = 8;             // phone border around the screen
const STATUS = 30;           // status bar height
const HOME = 22;             // home indicator strip height
const SCREEN_RADIUS = 22;    // rounded corners of the HA view
const MIN_W = 260;

/* ---------- settings ---------- */
const CFG_FILE = path.join(app.getPath('userData'), 'config.json');
const DEFAULTS = { url: '', startPath: '', alwaysOnTop: false, zoom: 1, allowSelfSigned: false, bounds: null };
let cfg = loadCfg();

function loadCfg() {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; }
  catch { return { ...DEFAULTS }; }
}
function saveCfg() {
  fs.mkdirSync(path.dirname(CFG_FILE), { recursive: true });
  fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2));
}

/** "homeassistant.local:8123" -> "http://homeassistant.local:8123" (origin only) */
function normUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) ? x.origin : '';
  } catch { return ''; }
}
function normPath(p) {
  p = String(p || '').trim();
  if (!p) return '';
  return p.startsWith('/') ? p : '/' + p;
}
const startUrl = () => cfg.url + normPath(cfg.startPath);
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ''; } };

/* ---------- window ---------- */
let win, view, ses;
let testHost = '';           // host allowed for self-signed certs during "test connection"
let boundsTimer = null;

function layout() {
  if (!win || !view) return;
  const [w, h] = win.getContentSize();
  view.setBounds({
    x: BEZEL, y: BEZEL + STATUS,
    width: Math.max(0, w - 2 * BEZEL),
    height: Math.max(0, h - BEZEL - STATUS - HOME),
  });
}

function saveBoundsSoon() {
  clearTimeout(boundsTimer);
  boundsTimer = setTimeout(() => {
    if (win && !win.isDestroyed()) { cfg.bounds = win.getBounds(); saveCfg(); }
  }, 500);
}

const send = (ch, ...a) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };
function showView(on) { if (view) view.setVisible(on); }

function loadHA() {
  if (!cfg.url) return openSettings(true);
  send('ui:panel', 'none');
  showView(true);
  view.webContents.loadURL(startUrl()).catch(() => { /* reported via did-fail-load */ });
}

function openSettings(firstRun = false) {
  showView(false);
  send('ui:panel', 'settings', { cfg: publicCfg(), firstRun });
}

const publicCfg = () => ({ url: cfg.url, startPath: cfg.startPath, alwaysOnTop: cfg.alwaysOnTop,
  zoom: cfg.zoom, allowSelfSigned: cfg.allowSelfSigned, version: DISPLAY_VERSION });

/* Wayland clients may not raise themselves; on KDE ask KWin via a one-shot script. */
function kwinKeepAbove(on, tries = ['qdbus6', 'qdbus']) {
  const file = path.join(os.tmpdir(), `miniha-kwin-${process.pid}.js`);
  const name = `miniha_ontop_${process.pid}_${Date.now()}`;
  fs.writeFileSync(file,
    `for (const w of workspace.windowList()) { if (w.pid === ${process.pid}) w.keepAbove = ${on ? 'true' : 'false'}; }\n`);
  const q = tries[0];
  const call = (args, cb) => execFile(q, ['org.kde.KWin', '/Scripting', ...args], { timeout: 3000 }, cb);
  call(['org.kde.kwin.Scripting.loadScript', file, name], (err) => {
    if (err) {
      if (err.code === 'ENOENT' && tries.length > 1) return kwinKeepAbove(on, tries.slice(1));
      fs.rm(file, () => {});
      return;
    }
    call(['org.kde.kwin.Scripting.start'], () => setTimeout(() =>
      call(['org.kde.kwin.Scripting.unloadScript', name], () => fs.rm(file, () => {})), 1000));
  });
}

function applyOnTop() {
  if (ON_WAYLAND && ON_KDE) kwinKeepAbove(cfg.alwaysOnTop);
  else win.setAlwaysOnTop(cfg.alwaysOnTop, 'floating');
}

function setOnTop(on) {
  cfg.alwaysOnTop = !!on;
  applyOnTop();
  saveCfg();
  send('ui:ontop', cfg.alwaysOnTop);
}

function setZoom(z) {
  cfg.zoom = Math.min(3, Math.max(0.3, Math.round(z * 100) / 100));
  view.webContents.setZoomFactor(cfg.zoom);
  saveCfg();
}

function handleShortcut(event, input) {
  if (input.type !== 'keyDown') return;
  const k = input.key.toLowerCase();
  const ctrl = input.control || input.meta;
  let done = true;
  if (k === 'f5' || (ctrl && k === 'r')) view.webContents.reload();
  else if (ctrl && k === ',') openSettings();
  else if (ctrl && k === 't') setOnTop(!cfg.alwaysOnTop);
  else if (ctrl && (k === '+' || k === '=')) setZoom(cfg.zoom + 0.1);
  else if (ctrl && k === '-') setZoom(cfg.zoom - 0.1);
  else if (ctrl && k === '0') setZoom(1);
  else if (ctrl && k === 'q') app.quit();
  else done = false;
  if (done) event.preventDefault();
}

function createWindow() {
  ses = session.fromPartition('persist:miniha');   // keeps the HA login between starts
  // Self-signed certificates: only for the configured host, and only if enabled.
  ses.setCertificateVerifyProc((req, cb) => {
    const allowed = (cfg.allowSelfSigned && req.hostname === hostOf(cfg.url)) ||
                    (testHost && req.hostname === testHost);
    cb(allowed ? 0 : -3);   // 0 = accept, -3 = use Chromium's normal verification
  });

  const b = cfg.bounds;
  const w = Math.max(MIN_W, b?.width || BASE_W);
  win = new BrowserWindow({
    width: w, height: Math.round(w / RATIO),
    x: b?.x, y: b?.y,
    minWidth: MIN_W, minHeight: Math.round(MIN_W / RATIO),
    frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
    resizable: true, alwaysOnTop: cfg.alwaysOnTop && !ON_WAYLAND, show: false,
    title: 'MiniHA', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'),
                      contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.setAspectRatio(RATIO);
  win.setMenu(null);

  view = new WebContentsView({ webPreferences: { session: ses, contextIsolation: true,
                                                 sandbox: true, nodeIntegration: false } });
  view.setBackgroundColor('#111418');
  if (typeof view.setBorderRadius === 'function') view.setBorderRadius(SCREEN_RADIUS);
  win.contentView.addChildView(view);
  layout();

  const wc = view.webContents;
  // Links to other sites open in the normal browser; HA itself stays in the window.
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    if (cfg.url && !url.startsWith(cfg.url + '/') && url !== cfg.url) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });
  wc.on('did-fail-load', (_e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;   // -3 = aborted (e.g. redirect)
    showView(false);
    send('ui:panel', 'error', { url, desc, code });
  });
  wc.on('did-finish-load', () => wc.setZoomFactor(cfg.zoom));
  wc.on('before-input-event', handleShortcut);
  win.webContents.on('before-input-event', handleShortcut);

  win.on('resize', () => { layout(); saveBoundsSoon(); });
  win.on('move', saveBoundsSoon);
  win.on('close', () => { cfg.bounds = win.getBounds(); saveCfg(); });
  win.once('ready-to-show', () => {
    win.show();
    if (cfg.alwaysOnTop) setTimeout(applyOnTop, 300);
  });

  win.loadFile(path.join(__dirname, 'shell.html'));
  win.webContents.once('did-finish-load', () => {
    send('ui:ontop', cfg.alwaysOnTop);
    if (cfg.url) loadHA(); else openSettings(true);
  });
}

/* ---------- IPC from shell.html ---------- */
ipcMain.handle('win:minimize', () => win.minimize());
ipcMain.handle('win:close', () => win.close());
ipcMain.handle('win:toggleTop', () => { setOnTop(!cfg.alwaysOnTop); return cfg.alwaysOnTop; });
ipcMain.handle('win:getSize', () => win.getSize());
ipcMain.handle('win:setWidth', (_e, width) => {
  const w = Math.max(MIN_W, Math.round(Number(width) || BASE_W));
  win.setSize(w, Math.round(w / RATIO));
});
ipcMain.handle('nav:home', () => loadHA());
ipcMain.handle('nav:reload', () => (cfg.url ? view.webContents.reload() : openSettings(true)));
ipcMain.handle('settings:open', () => openSettings());
ipcMain.handle('settings:cancel', () => (cfg.url ? loadHA() : openSettings(true)));

ipcMain.handle('settings:test', async (_e, raw, allowSelfSigned) => {
  const origin = normUrl(raw);
  if (!origin) return { ok: false, msg: 'Ungültige Adresse' };
  testHost = allowSelfSigned ? hostOf(origin) : '';
  try {
    const r = await ses.fetch(origin + '/manifest.json', { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return { ok: false, origin, msg: `Server antwortet mit HTTP ${r.status}` };
    const j = await r.json().catch(() => null);
    if (j && /home assistant/i.test(j.name || '')) return { ok: true, origin, msg: 'Home Assistant gefunden ✓' };
    return { ok: false, warn: true, origin, msg: 'Server erreichbar, aber kein Home Assistant erkannt' };
  } catch (err) {
    const why = err?.name === 'TimeoutError' ? 'Zeitüberschreitung' : (err?.message || String(err));
    return { ok: false, origin, msg: 'Nicht erreichbar: ' + why };
  } finally {
    testHost = '';
  }
});

ipcMain.handle('settings:save', (_e, data) => {
  const url = normUrl(data?.url);
  if (!url) return { ok: false, msg: 'Bitte eine gültige Adresse eingeben' };
  cfg.url = url;
  cfg.startPath = normPath(data.startPath);
  cfg.allowSelfSigned = !!data.allowSelfSigned;
  cfg.zoom = Math.min(3, Math.max(0.3, Number(data.zoom) || 1));
  saveCfg();
  setOnTop(!!data.alwaysOnTop);
  loadHA();
  return { ok: true };
});

/* ---------- app lifecycle ---------- */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
