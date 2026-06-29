const { sendRawJob } = require('./printing/WinSpoolRaw');
const { PrinterDetector } = require('../src/printing/PrinterDetector');
const PrinterManager = require('../src/printing/PrinterManager');
const ReceiptService = require('../src/printing/ReceiptService');

let detector;
let manager;
let receiptService;
let mainWindowRef = null;
let databaseApiRef = null;

async function electronGetPrinters() {
  if (!mainWindowRef) {
    throw new Error('النافذة الرئيسية غير جاهزة.');
  }
  const webContents = mainWindowRef.webContents;
  if (typeof webContents.getPrintersAsync === 'function') {
    return webContents.getPrintersAsync();
  }
  return webContents.getPrinters();
}

function initializePrintBridge(mainWindow, databaseApi) {
  mainWindowRef = mainWindow;
  databaseApiRef = databaseApi;
  detector = new PrinterDetector(electronGetPrinters);
  manager = new PrinterManager(detector, sendRawJob);
  receiptService = new ReceiptService(manager, {
    onPrinted: ({ printerName }) => {
      databaseApiRef?.updateLastConnectedPrinter?.(printerName);
    },
  });
}

async function refreshPrinters() {
  return detector.refresh();
}

async function printOrderForBridge(order) {
  return receiptService.printOrder(order, databaseApiRef.getPrinterSettings());
}

function registerPrintIpc(ipcMain) {
  ipcMain.handle('printing:list-printers', async () => refreshPrinters());
  ipcMain.handle('printing:get-printer-settings', () => databaseApiRef.getPrinterSettings());
  ipcMain.handle('printing:update-printer-settings', (_event, payload) => databaseApiRef.updatePrinterSettings(payload));
  ipcMain.handle('printing:test', async () => {
    const settings = databaseApiRef.getSettings();
    const printerSettings = databaseApiRef.getPrinterSettings();
    const printer = manager.resolveTargetPrinter(printerSettings);
    return receiptService.printTestReceipt({ settings, printerSettings, printer });
  });
  ipcMain.handle('printing:preview-test', async () => {
    const settings = databaseApiRef.getSettings();
    const printerSettings = databaseApiRef.getPrinterSettings();
    const printer = manager.resolveTargetPrinter(printerSettings);
    return receiptService.previewTestReceipt({ settings, printer });
  });

  ipcMain.handle('orders:print', async (_event, orderId) => {
    const order = databaseApiRef.getOrder(orderId);
    if (!order) throw new Error('الطلب غير موجود');
    await receiptService.printOrder(order, databaseApiRef.getPrinterSettings());
    return true;
  });

  ipcMain.handle('orders:preview', async (_event, { orderId, subtitle = 'استلام' }) => {
    const order = databaseApiRef.getOrder(orderId);
    if (!order) throw new Error('الطلب غير موجود');
    return receiptService.previewReceipt(order, subtitle);
  });

  ipcMain.handle('daily-sales:print', async (_event, filters) => {
    const report = databaseApiRef.getDailySalesDetail(filters);
    await receiptService.printDailyReport(report, databaseApiRef.getPrinterSettings());
    return true;
  });

  ipcMain.handle('daily-sales:preview', async (_event, filters) => {
    const report = databaseApiRef.getDailySalesDetail(filters);
    return receiptService.previewDailyReport(report);
  });

  ipcMain.handle('reports:print-monthly', async (_event, payload = {}) => {
    const report = databaseApiRef.getMonthlyReport(payload);
    await receiptService.printMonthlyReport(report, databaseApiRef.getPrinterSettings());
    return true;
  });

  ipcMain.handle('reports:print-yearly', async (_event, payload = {}) => {
    const report = databaseApiRef.getYearlyReport(payload);
    await receiptService.printYearlyReport(report, databaseApiRef.getPrinterSettings());
    return true;
  });

  ipcMain.handle('reports:print-cashier', async (_event, payload = {}) => {
    const report = databaseApiRef.getCashierReport(payload);
    await receiptService.printCashierReport(report, databaseApiRef.getPrinterSettings());
    return true;
  });

  ipcMain.handle('reports:print-shift', async (_event, filters) => {
    const report = databaseApiRef.getDailySalesDetail(filters);
    await receiptService.printShiftReport(report, databaseApiRef.getPrinterSettings());
    return true;
  });
}

module.exports = {
  initializePrintBridge,
  refreshPrinters,
  registerPrintIpc,
  printOrderForBridge,
};
