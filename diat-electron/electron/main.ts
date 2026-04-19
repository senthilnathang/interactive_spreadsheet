import { app, BrowserWindow, ipcMain, dialog, shell, session } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import Store from 'electron-store';

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.disableHardwareAcceleration();
process.env.ELECTRON_DISABLE_GPU_COMPOSITING = '1';
process.env.GTK_IM_MODULE = 'cedilla';

const store = new Store();

let mainWindow: BrowserWindow | null = null;

const isDev = !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(__dirname, '../../dist/index.html');
    console.log('Loading index from:', indexPath);
    mainWindow.loadFile(indexPath).then(() => {
      console.log('Page loaded successfully');
    }).catch((err) => {
      console.error('Failed to load page:', err);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('maximize-change', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('maximize-change', false);
  });

  // Ensure window receives focus properly
  mainWindow.on('focus', () => {
    console.log('Window focused');
  });

  const args = process.argv.slice(isDev ? 2 : 1);
  const fileArg = args.find(arg => !arg.startsWith('-') && (arg.endsWith('.csv') || arg.endsWith('.xlsx') || arg.endsWith('.xls')));
  if (fileArg) {
    mainWindow.webContents.on('did-finish-load', () => {
      mainWindow?.webContents.send('file:from-cli', fileArg);
    });
  }
}

ipcMain.handle('file:open-dialog', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Spreadsheets', extensions: ['csv', 'xls', 'xlsx', 'ods'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  return result;
});

ipcMain.handle('file:read', async (_event, filePath: string) => {
  try {
    if (!filePath || typeof filePath !== 'string') {
      throw new Error('Invalid file path');
    }
    const normalizedPath = path.normalize(filePath);
    if (normalizedPath.includes('..')) {
      throw new Error('Path traversal not allowed');
    }
    const allowedExtensions = ['.csv', '.xls', '.xlsx', '.ods'];
    const ext = path.extname(normalizedPath).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      throw new Error('Unsupported file type');
    }
    const buffer = await fs.promises.readFile(normalizedPath);
    const stats = await fs.promises.stat(normalizedPath);
    return {
      data: Array.from(buffer),
      name: path.basename(normalizedPath),
      path: normalizedPath,
      size: stats.size,
      lastModified: stats.mtimeMs,
    };
  } catch (error) {
    throw new Error(`Failed to read file: ${(error as Error).message}`);
  }
});

ipcMain.handle('export:save-dialog', async (_event, options) => {
  const result = await dialog.showSaveDialog({
    defaultPath: options?.defaultPath,
    filters: options?.filters || [
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  return result;
});

ipcMain.handle('export:write-file', async (_event, filePath: string, data: string | number[]) => {
  try {
    if (!filePath || typeof filePath !== 'string') {
      throw new Error('Invalid file path');
    }
    const normalizedPath = path.normalize(filePath);
    if (normalizedPath.includes('..')) {
      throw new Error('Path traversal not allowed');
    }
    const dir = path.dirname(normalizedPath);
    await fs.promises.mkdir(dir, { recursive: true });
    
    if (typeof data === 'string') {
      await fs.promises.writeFile(normalizedPath, data, 'utf-8');
    } else {
      const buffer = Buffer.from(data);
      await fs.promises.writeFile(normalizedPath, buffer);
    }
  } catch (error) {
    throw new Error(`Failed to write file: ${(error as Error).message}`);
  }
});

ipcMain.handle('store:get', async (_event, key: string) => {
  return store.get(key);
});

ipcMain.handle('store:set', async (_event, key: string, value: unknown) => {
  store.set(key, value);
});

ipcMain.handle('print:pdf', async () => {
  if (!mainWindow) throw new Error('No window available');
  const data = await mainWindow.webContents.printToPDF({
    printBackground: true,
    landscape: true,
  });
  return data;
});

ipcMain.on('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});

ipcMain.on('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:is-maximized', () => {
  return mainWindow?.isMaximized() ?? false;
});

ipcMain.on('shell:open-external', (_event, url: string) => {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
      shell.openExternal(url);
    }
  } catch {
    // Invalid URL, ignore
  }
});

app.whenReady().then(() => {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "connect-src 'self' ws://localhost:*",
        ].join('; '),
      },
    });
  });

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
