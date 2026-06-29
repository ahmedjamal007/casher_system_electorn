class PrinterManager {
  constructor(printerDetector, sendRawFn) {
    this.detector = printerDetector;
    this.sendRawFn = sendRawFn;
  }

  resolveTargetPrinter(printerSettings = {}) {
    const configured = this.detector.findByName(printerSettings.receiptPrinterName || printerSettings.receipt_printer_name);
    if (configured) return configured;
    const fallback = this.detector.getDefaultPrinter();
    if (fallback) return fallback;
    throw new Error('لم يتم العثور على طابعة. اختر طابعة من الإعدادات أو عيّن طابعة افتراضية في Windows.');
  }

  resolveProfile(printerSettings = {}, printer = null) {
    const manualProfile = printerSettings.printerProfile || printerSettings.printer_profile;
    if (manualProfile && manualProfile !== 'auto') {
      return manualProfile;
    }
    if (printerSettings.autoDetectEnabled === false || printerSettings.auto_detect_enabled === 0) {
      return manualProfile || 'escpos';
    }
    return printer?.detectedProfile || 'escpos';
  }

  async printBuffer(buffer, printerSettings = {}) {
    const printer = this.resolveTargetPrinter(printerSettings);
    await this.sendRawFn(printer.name, buffer);
    return {
      printerName: printer.name,
      displayName: printer.displayName,
      profile: this.resolveProfile(printerSettings, printer),
    };
  }
}

module.exports = PrinterManager;
