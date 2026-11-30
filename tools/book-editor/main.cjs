// The book editor's desktop window (Electron). It starts the editor's local server (server.mjs) and shows the editor
// page in a window of its own, with a menu, and asks before closing with unsaved changes.

const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

let win;
let origin;
let quitting = false;

const run = js => (win && !win.isDestroyed() ? win.webContents.executeJavaScript(js) : Promise.resolve());

function menu() {
  const isMac = process.platform === 'darwin';
  return Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Save book', accelerator: 'CmdOrCtrl+S', click: () => run('window.__editor?.save()') },
        { label: 'Publish (pull request into develop)…', accelerator: 'CmdOrCtrl+Shift+P', click: () => run('window.__editor?.openPublish()') },
        { label: 'Reload from disk', accelerator: 'CmdOrCtrl+Shift+R', click: () => run('window.__editor?.reloadFromDisk()') },
        { type: 'separator' },
        { label: 'Open the panel gallery (saved book)', click: () => run('window.__editor?.openGallery()') },
        { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: () => run('window.__editor?.openSettings()') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo change', accelerator: 'CmdOrCtrl+Alt+Z', click: () => run('window.__editor?.undo()') },
        { label: 'Redo change', accelerator: 'CmdOrCtrl+Alt+Y', click: () => run('window.__editor?.redo()') },
        { type: 'separator' },
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'Page',
      submenu: [
        { label: 'Previous page', accelerator: 'Alt+Left', click: () => run('window.__editor?.step(-1)') },
        { label: 'Next page', accelerator: 'Alt+Right', click: () => run('window.__editor?.step(1)') },
        { type: 'separator' },
        { label: 'Translate this page EN → ES', click: () => run("window.__editor?.translatePage('en','es')") },
        { label: 'Translate this page ES → EN', click: () => run("window.__editor?.translatePage('es','en')") },
      ],
    },
    {
      label: 'Mode',
      submenu: [
        { label: 'Book', accelerator: 'CmdOrCtrl+1', click: () => run("window.__editor?.goMode('book')") },
        { label: 'Practices', accelerator: 'CmdOrCtrl+2', click: () => run("window.__editor?.goMode('practices')") },
      ],
    },
    {
      label: 'View',
      submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }],
    },
  ]);
}

async function createWindow() {
  const { startEditorServer } = await import(pathToFileURL(join(__dirname, 'server.mjs')).href);
  const started = await startEditorServer();
  origin = started.origin;
  win = new BrowserWindow({
    width: 1600, height: 1000, minWidth: 1100, minHeight: 700,
    title: 'The Roots — Editor',
    backgroundColor: '#17130f',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  Menu.setApplicationMenu(menu());
  // links and the gallery open in their own windows; anything outside the editor's server opens in the browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(origin)) return { action: 'allow', overrideBrowserWindowOptions: { width: 1400, height: 900, autoHideMenuBar: true } };
    void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origin)) { e.preventDefault(); void shell.openExternal(url); } });
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    run('Boolean(window.__editor?.dirty())').then(async dirty => {
      if (!dirty) { quitting = true; win.close(); return; }
      const { response } = await dialog.showMessageBox(win, {
        type: 'question', buttons: ['Save and close', 'Close without saving', 'Cancel'], defaultId: 0, cancelId: 2,
        message: 'The book has unsaved changes.',
      });
      if (response === 2) return;
      if (response === 0) {
        const ok = await run('window.__editor.save()');
        if (!ok) return;
      }
      quitting = true;
      win.close();
    }).catch(() => { quitting = true; win.close(); });
  });
  await win.loadURL(started.url);
}

app.whenReady().then(createWindow).catch(err => {
  dialog.showErrorBox('The Roots book editor could not start', String(err?.stack ?? err));
  app.quit();
});
app.on('window-all-closed', () => app.quit());
