'use strict';
/* UI logic for the phone shell (status bar, settings, error panel, resize grip). */
const api = window.miniha;
const $ = (id) => document.getElementById(id);

/* clock */
function tick() {
  const d = new Date();
  $('clock').textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}
tick();
setInterval(tick, 5000);

/* status bar buttons */
$('bReload').onclick = () => api.invoke('nav:reload');
$('bTop').onclick = () => api.invoke('win:toggleTop');
$('bSettings').onclick = () => api.invoke('settings:open');
$('bMin').onclick = () => api.invoke('win:minimize');
$('bClose').onclick = () => api.invoke('win:close');
$('pill').onclick = () => api.invoke('nav:home');
api.on('ui:ontop', (on) => $('bTop').classList.toggle('on', !!on));

/* panels */
let hasUrl = false;
function showPanel(name) {
  $('pSettings').classList.toggle('show', name === 'settings');
  $('pError').classList.toggle('show', name === 'error');
}

api.on('ui:panel', (name, data) => {
  showPanel(name);
  if (name === 'settings') fillSettings(data);
  if (name === 'error') {
    $('errDesc').textContent = describe(data.code, data.desc);
    $('errUrl').textContent = data.url || '';
  }
});

function describe(code, desc) {
  const map = {
    '-105': 'Adresse nicht gefunden (DNS).',
    '-102': 'Verbindung abgelehnt. Läuft Home Assistant?',
    '-118': 'Zeitüberschreitung bei der Verbindung.',
    '-106': 'Keine Netzwerkverbindung.',
    '-202': 'Zertifikat nicht vertrauenswürdig. In den Einstellungen kannst du selbstsignierte Zertifikate erlauben.',
  };
  return map[String(code)] || `Fehler ${code}: ${desc}`;
}

function fillSettings({ cfg, firstRun }) {
  hasUrl = !!cfg.url;
  $('setSub').textContent = firstRun ? 'Willkommen! Gib die Adresse deines Home Assistant ein.' : 'Einstellungen';
  $('url').value = cfg.url || '';
  $('path').value = cfg.startPath || '';
  $('ontop').checked = !!cfg.alwaysOnTop;
  $('selfsigned').checked = !!cfg.allowSelfSigned;
  $('zoom').value = Math.round((cfg.zoom || 1) * 100);
  $('zoomVal').textContent = $('zoom').value + '%';
  $('bCancel').disabled = !hasUrl;
  $('ver').textContent = 'MiniHA ' + cfg.version + ' · MIT-Lizenz';
  setMsg('', '');
  setTimeout(() => $('url').focus(), 50);
}

function setMsg(text, cls) {
  $('testMsg').textContent = text;
  $('testMsg').className = 'msg ' + (cls || '');
}

$('zoom').oninput = () => { $('zoomVal').textContent = $('zoom').value + '%'; };

$('bTest').onclick = async () => {
  setMsg('Teste Verbindung …', '');
  $('bTest').disabled = true;
  try {
    const r = await api.invoke('settings:test', $('url').value, $('selfsigned').checked);
    if (r.origin) $('url').value = r.origin;
    setMsg(r.msg, r.ok ? 'ok' : r.warn ? 'warn' : 'bad');
  } finally {
    $('bTest').disabled = false;
  }
};

$('bCancel').onclick = () => api.invoke('settings:cancel');

$('pSettings').onsubmit = async (e) => {
  e.preventDefault();
  const r = await api.invoke('settings:save', {
    url: $('url').value,
    startPath: $('path').value,
    alwaysOnTop: $('ontop').checked,
    allowSelfSigned: $('selfsigned').checked,
    zoom: Number($('zoom').value) / 100,
  });
  if (!r.ok) setMsg(r.msg, 'bad');
};

$('bRetry').onclick = () => api.invoke('nav:home');
$('bErrSettings').onclick = () => api.invoke('settings:open');

/* resize grip: keeps the phone aspect ratio (main.js derives the height) */
const grip = $('grip');
grip.addEventListener('pointerdown', async (e) => {
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  const startX = e.screenX;
  const [startW] = await api.invoke('win:getSize');
  let pending = false;
  const move = (ev) => {
    if (pending) return;
    pending = true;
    api.invoke('win:setWidth', startW + (ev.screenX - startX)).finally(() => { pending = false; });
  };
  const up = () => {
    grip.removeEventListener('pointermove', move);
    grip.removeEventListener('pointerup', up);
    grip.removeEventListener('pointercancel', up);
  };
  grip.addEventListener('pointermove', move);
  grip.addEventListener('pointerup', up);
  grip.addEventListener('pointercancel', up);
});
