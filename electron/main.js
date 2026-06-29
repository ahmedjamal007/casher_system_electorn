const path = require('path');
const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const db = require('./db/database');
const { initializePrintBridge, registerPrintIpc, refreshPrinters, printOrderForBridge } = require('./printBridge');

const isDev = Boolean(process.env.ELECTRON_START_URL || !app.isPackaged);

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1100,
    minHeight: 720,
    title: 'Restaurant Cashier POS',
    backgroundColor: '#f6f3ee',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL || 'http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  }

  return mainWindow;
}

function registerIpc() {
  ipcMain.handle('auth:login', (_event, credentials) => db.authenticate(credentials.username, credentials.password));
  ipcMain.handle('catalog:get', () => db.getCatalog());
  ipcMain.handle('users:list', () => db.listUsers());
  ipcMain.handle('users:cashiers', () => db.listCashiers());
  ipcMain.handle('users:create', (_event, payload) => db.createUser(payload));
  ipcMain.handle('users:update', (_event, payload) => db.updateUser(payload.id, payload));
  ipcMain.handle('users:delete', (_event, id) => db.deleteUser(id));
  ipcMain.handle('categories:create', (_event, payload) => db.createCategory(payload));
  ipcMain.handle('categories:update', (_event, payload) => db.updateCategory(payload.id, payload));
  ipcMain.handle('categories:delete', (_event, id) => db.deleteCategory(id));
  ipcMain.handle('products:create', (_event, payload) => db.createProduct(payload));
  ipcMain.handle('products:update', (_event, payload) => db.updateProduct(payload.id, payload));
  ipcMain.handle('products:delete', (_event, id) => db.deleteProduct(id));
  ipcMain.handle('settings:get', () => db.getSettings());
  ipcMain.handle('settings:update', (_event, payload) => db.updateSettings(payload));
  ipcMain.handle('settings:pick-logo', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select restaurant logo',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }],
    });
    if (result.canceled || !result.filePaths.length) return '';
    return result.filePaths[0];
  });
  ipcMain.handle('orders:create', async (_event, payload) => {
    const order = db.createOrder(payload);
    if (payload.autoPrint) {
      try {
        await printOrderForBridge(order);
      } catch (error) {
        return { order, printError: error.message };
      }
    }
    return { order };
  });
  ipcMain.handle('orders:list', (_event, filters) => db.listOrders(filters));
  ipcMain.handle('orders:get', (_event, orderId) => db.getOrder(orderId));
  ipcMain.handle('daily-sales:list', (_event, filters) => db.listDailySales(filters));
  ipcMain.handle('daily-sales:delete', (_event, filters) => db.deleteDailySales(filters));
  ipcMain.handle('reports:dashboard', () => db.getDashboardStats());
  ipcMain.handle('reports:all', () => db.getReports());

  registerPrintIpc(ipcMain);
}

app.whenReady().then(async () => {
  await db.initDatabase(app.getPath('userData'));
  registerIpc();
  const mainWindow = createWindow();
  initializePrintBridge(mainWindow, db);
  await refreshPrinters();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const window = createWindow();
      initializePrintBridge(window, db);
      refreshPrinters();
    }
  });
});

if (!isDev) {
  app.setAppUserModelId('com.restaurant.cashier.pos');
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
