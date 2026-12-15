'use strict';
// Bridge for shell.html only (the Home Assistant view gets no preload and no IPC).
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE = ['win:minimize', 'win:close', 'win:toggleTop', 'win:getSize', 'win:setWidth',
  'nav:home', 'nav:reload', 'settings:open', 'settings:cancel', 'settings:test', 'settings:save'];
const EVENTS = ['ui:panel', 'ui:ontop'];

contextBridge.exposeInMainWorld('miniha', {
  invoke: (ch, ...args) =>
    INVOKE.includes(ch) ? ipcRenderer.invoke(ch, ...args) : Promise.reject(new Error('blocked: ' + ch)),
  on: (ch, fn) => { if (EVENTS.includes(ch)) ipcRenderer.on(ch, (_e, ...args) => fn(...args)); },
});
