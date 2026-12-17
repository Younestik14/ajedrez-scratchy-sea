// Proceso principal de Electron: abre la ventana y sirve la app por app:// (necesario para el .wasm de Stockfish).
const { app, BrowserWindow, protocol, net, Menu, screen } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..', '..');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });

  Menu.setApplicationMenu(null);
  // Escalado a la pantalla del PC: la ventana ocupa el área útil del monitor y la interfaz (diseñada a 1280x820)
  // se amplía o reduce con el zoom para verse igual en un portátil pequeño, con escala de Windows al 150 % o en 4K.
  const DESIGN = { w: 1280, h: 820 };
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    width: Math.min(sw, Math.round(sh * DESIGN.w / DESIGN.h)), height: sh, minWidth: 640, minHeight: 420,
    title: 'Ajedrez Scratchy SEA', backgroundColor: '#050605', show: false,
    icon: path.join(ROOT, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const fit = () => {
    const [w, h] = win.getContentSize();
    win.webContents.setZoomFactor(Math.max(0.5, Math.min(3, Math.min(w / DESIGN.w, h / DESIGN.h))));
  };
  win.on('resize', fit);
  win.webContents.on('did-finish-load', fit);
  win.once('ready-to-show', () => { win.maximize(); fit(); win.show(); });
  win.loadURL('app://local/src/renderer/index.html');
});

app.on('window-all-closed', () => app.quit());
