const missingElectron = () => {
  throw new Error('POS backend is available only inside the Electron desktop app.');
};

const backend = window.posAPI || {
  auth: { login: missingElectron },
  catalog: { get: missingElectron },
  users: {
    list: missingElectron,
    cashiers: missingElectron,
    create: missingElectron,
    update: missingElectron,
    delete: missingElectron,
  },
  categories: {
    create: missingElectron,
    update: missingElectron,
    delete: missingElectron,
  },
  products: {
    create: missingElectron,
    update: missingElectron,
    delete: missingElectron,
  },
  settings: {
    get: missingElectron,
    update: missingElectron,
    pickLogo: missingElectron,
  },
  printing: {
    listPrinters: missingElectron,
    getPrinterSettings: missingElectron,
    updatePrinterSettings: missingElectron,
    testPrint: missingElectron,
    previewTest: missingElectron,
  },
  orders: {
    create: missingElectron,
    list: missingElectron,
    get: missingElectron,
    print: missingElectron,
    preview: missingElectron,
  },
  dailySales: {
    list: missingElectron,
    delete: missingElectron,
    print: missingElectron,
    preview: missingElectron,
  },
  reports: {
    dashboard: missingElectron,
    all: missingElectron,
    printMonthly: missingElectron,
    printYearly: missingElectron,
    printCashier: missingElectron,
    printShift: missingElectron,
  },
};

export default backend;
