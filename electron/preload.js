const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('posAPI', {
  auth: {
    login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
  },
  catalog: {
    get: () => ipcRenderer.invoke('catalog:get'),
  },
  users: {
    list: () => ipcRenderer.invoke('users:list'),
    cashiers: () => ipcRenderer.invoke('users:cashiers'),
    create: (payload) => ipcRenderer.invoke('users:create', payload),
    update: (payload) => ipcRenderer.invoke('users:update', payload),
    delete: (id) => ipcRenderer.invoke('users:delete', id),
  },
  categories: {
    create: (payload) => ipcRenderer.invoke('categories:create', payload),
    update: (payload) => ipcRenderer.invoke('categories:update', payload),
    delete: (id) => ipcRenderer.invoke('categories:delete', id),
  },
  products: {
    create: (payload) => ipcRenderer.invoke('products:create', payload),
    update: (payload) => ipcRenderer.invoke('products:update', payload),
    delete: (id) => ipcRenderer.invoke('products:delete', id),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (payload) => ipcRenderer.invoke('settings:update', payload),
    pickLogo: () => ipcRenderer.invoke('settings:pick-logo'),
  },
  printing: {
    listPrinters: () => ipcRenderer.invoke('printing:list-printers'),
    getPrinterSettings: () => ipcRenderer.invoke('printing:get-printer-settings'),
    updatePrinterSettings: (payload) => ipcRenderer.invoke('printing:update-printer-settings', payload),
    testPrint: () => ipcRenderer.invoke('printing:test'),
    previewTest: () => ipcRenderer.invoke('printing:preview-test'),
  },
  orders: {
    create: (payload) => ipcRenderer.invoke('orders:create', payload),
    list: (filters) => ipcRenderer.invoke('orders:list', filters),
    get: (orderId) => ipcRenderer.invoke('orders:get', orderId),
    print: (orderId) => ipcRenderer.invoke('orders:print', orderId),
    preview: (payload) => ipcRenderer.invoke('orders:preview', payload),
  },
  dailySales: {
    list: (filters) => ipcRenderer.invoke('daily-sales:list', filters),
    delete: (filters) => ipcRenderer.invoke('daily-sales:delete', filters),
    print: (filters) => ipcRenderer.invoke('daily-sales:print', filters),
    preview: (filters) => ipcRenderer.invoke('daily-sales:preview', filters),
  },
  reports: {
    dashboard: () => ipcRenderer.invoke('reports:dashboard'),
    all: () => ipcRenderer.invoke('reports:all'),
    printMonthly: (payload) => ipcRenderer.invoke('reports:print-monthly', payload),
    printYearly: (payload) => ipcRenderer.invoke('reports:print-yearly', payload),
    printCashier: (payload) => ipcRenderer.invoke('reports:print-cashier', payload),
    printShift: (filters) => ipcRenderer.invoke('reports:print-shift', filters),
  },
});
