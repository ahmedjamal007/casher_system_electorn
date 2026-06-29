const { detectPrinterType, isVirtualPrinterName } = require('./printerProfiles');

function normalizeElectronPrinter(printer = {}) {
  const detected = detectPrinterType(printer);
  return {
    name: printer.name,
    displayName: printer.displayName || printer.name,
    description: printer.description || '',
    driverName: printer.options?.['printer-make-and-model'] || printer.options?.['printer-info'] || '',
    isDefault: Boolean(printer.isDefault),
    status: printer.status || 0,
    isVirtual: detected.kind === 'virtual' || isVirtualPrinterName(printer.name),
    detectedKind: detected.kind,
    detectedProfile: detected.profile,
    detectedLabel: detected.label,
  };
}

class PrinterDetector {
  constructor(getPrintersFn) {
    this.getPrintersFn = getPrintersFn;
    this.cache = [];
  }

  async refresh() {
    const printers = await this.getPrintersFn();
    this.cache = printers.map(normalizeElectronPrinter).filter((printer) => !printer.isVirtual);
    return this.getPrinters();
  }

  getPrinters() {
    return this.cache;
  }

  getDefaultPrinter() {
    return this.cache.find((printer) => printer.isDefault) || this.cache[0] || null;
  }

  findByName(name = '') {
    const normalized = String(name || '').trim();
    if (!normalized) return null;
    return this.cache.find((printer) => printer.name === normalized || printer.displayName === normalized) || null;
  }
}

module.exports = {
  PrinterDetector,
  normalizeElectronPrinter,
};
