const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater'); // IMPORTA O UPDATER

// TRAVAS DO CHROMIUM: Garante performance máxima e impede o app de "dormir" em segundo plano
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-features', 'OcclusionTracker'); // Evita que o OBS congele a captura ao minimizar

let mainWindow;
let isGhostMode = false;
let currentHotkeys = {};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 650, // Aumentado levemente para encaixar o botão de reset perfeitamente
    frame: false,
    transparent: true,
    alwaysOnTop: false, // Fica livre para você jogar sem ele travar na sua frente
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false // Não reduz o processamento do Chromium em segundo plano
    }
  });

  mainWindow.loadFile('index.html');

  // Verifica se há atualizações assim que a janela estiver pronta
  mainWindow.once('ready-to-show', () => {
    autoUpdater.checkForUpdatesAndNotify();
  });
}

function updateSystemHotkeys(newHotkeys) {
  globalShortcut.unregisterAll();
  currentHotkeys = newHotkeys;

  // ATALHO: Alt+F8 (Modo OBS: Limpa o fundo e esconde configs para a Stream)
  globalShortcut.register('Alt+F8', () => {
    isGhostMode = !isGhostMode;
    mainWindow.webContents.send('toggle-obs-mode', isGhostMode);
  });

  // ATALHO: Alt+F9 (Minimiza / Restaura a janela para sair da sua frente)
  globalShortcut.register('Alt+F9', () => {
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    } else {
      mainWindow.minimize(); // Vai direto para segundo plano
    }
  });

  // Hotkeys dos Contadores (Lendo o alfabeto N, B, C, F1-F12 salvos do LocalStorage)
  if (currentHotkeys.safes) globalShortcut.register(currentHotkeys.safes, () => sendCommand('add-safe'));
  if (currentHotkeys.reds) globalShortcut.register(currentHotkeys.reds, () => sendCommand('add-red'));
  if (currentHotkeys.golds) globalShortcut.register(currentHotkeys.golds, () => sendCommand('add-gold'));
  if (currentHotkeys.kills) globalShortcut.register(currentHotkeys.kills, () => sendCommand('add-kill'));
  if (currentHotkeys.deaths) globalShortcut.register(currentHotkeys.deaths, () => sendCommand('add-death'));
  if (currentHotkeys.extractions) globalShortcut.register(currentHotkeys.extractions, () => sendCommand('add-extraction'));
  if (currentHotkeys.maps) globalShortcut.register(currentHotkeys.maps, () => sendCommand('next-map'));
  if (currentHotkeys.keyMode) globalShortcut.register(currentHotkeys.keyMode, () => sendCommand('toggle-key'));
}

// OUVINTE PARA FECHAR A JANELA VINDO DO BOTÃO DO HTML
ipcMain.on('window-close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
  }
});

ipcMain.on('save-hotkeys', (event, newHotkeys) => {
  updateSystemHotkeys(newHotkeys);
});

function sendCommand(event) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(event);
  }
}

app.whenReady().then(createWindow);

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ==========================================
// EVENTOS DO AUTO-UPDATER
// ==========================================
autoUpdater.on('update-available', () => {
  // Opcional: Avisar o HTML que uma atualização foi encontrada e está baixando
  sendCommand('update-available');
});

autoUpdater.on('update-downloaded', () => {
  // Quando o download terminar, força a instalação e reinicia o app automaticamente
  autoUpdater.quitAndInstall();
});