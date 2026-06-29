const { transformToPrinterCommands, transformToSvg, toBinaryBuffer } = require('./ReceiptRenderer');
const ReceiptTemplate = require('./ReceiptTemplates/ReceiptTemplate');
const KitchenTicketTemplate = require('./ReceiptTemplates/KitchenTicketTemplate');
const DailyReportTemplate = require('./ReceiptTemplates/DailyReportTemplate');
const MonthlyReportTemplate = require('./ReceiptTemplates/MonthlyReportTemplate');
const YearlyReportTemplate = require('./ReceiptTemplates/YearlyReportTemplate');
const CashierReportTemplate = require('./ReceiptTemplates/CashierReportTemplate');
const ShiftReportTemplate = require('./ReceiptTemplates/ShiftReportTemplate');
const RefundReceiptTemplate = require('./ReceiptTemplates/RefundReceiptTemplate');
const TestReceiptTemplate = require('./ReceiptTemplates/TestReceiptTemplate');

class ReceiptService {
  constructor(printerManager, options = {}) {
    this.printerManager = printerManager;
    this.onPrinted = options.onPrinted || (() => {});
  }

  async renderSvg(templateFn, data) {
    const document = templateFn(data);
    return transformToSvg(document);
  }

  async renderPreview(templateFn, data) {
    const document = templateFn(data);
    return {
      document,
      svg: transformToSvg(document),
    };
  }

  async printDocument(templateFn, data, printerSettings = {}) {
    const document = templateFn(data);
    const printer = this.printerManager.resolveTargetPrinter(printerSettings);
    const profile = this.printerManager.resolveProfile(printerSettings, printer);
    const commands = await transformToPrinterCommands(document, profile, { useImageMode: true });
    const buffer = toBinaryBuffer(commands);
    const result = await this.printerManager.printBuffer(buffer, printerSettings);
    this.onPrinted({
      ...result,
      template: templateFn.name || 'anonymous',
    });
    return result;
  }

  printReceipt(order, subtitle = 'استلام') {
    return this.printDocument((payload) => ReceiptTemplate(payload, subtitle), order);
  }

  printKitchenTicket(order, printerSettings = {}) {
    return this.printDocument(KitchenTicketTemplate, order, printerSettings);
  }

  printCustomerReceipt(order, printerSettings = {}) {
    return this.printDocument((payload) => ReceiptTemplate(payload, 'استلام'), order, printerSettings);
  }

  printRefundReceipt(order, printerSettings = {}) {
    return this.printDocument(RefundReceiptTemplate, order, printerSettings);
  }

  printDailyReport(report, printerSettings = {}) {
    return this.printDocument(DailyReportTemplate, report, printerSettings);
  }

  printMonthlyReport(report, printerSettings = {}) {
    return this.printDocument(MonthlyReportTemplate, report, printerSettings);
  }

  printYearlyReport(report, printerSettings = {}) {
    return this.printDocument(YearlyReportTemplate, report, printerSettings);
  }

  printCashierReport(report, printerSettings = {}) {
    return this.printDocument(CashierReportTemplate, report, printerSettings);
  }

  printShiftReport(report, printerSettings = {}) {
    return this.printDocument(ShiftReportTemplate, report, printerSettings);
  }

  printTestReceipt({ settings, printerSettings, printer }) {
    return this.printDocument(
      (payload) => TestReceiptTemplate(payload),
      { settings, printer: printer || {} },
      printerSettings
    );
  }

  async printOrder(order, printerSettings = {}) {
    await this.printKitchenTicket(order, printerSettings);
    await this.printCustomerReceipt(order, printerSettings);
    return true;
  }

  previewReceipt(order, subtitle = 'استلام') {
    return this.renderPreview((payload) => ReceiptTemplate(payload, subtitle), order);
  }

  previewDailyReport(report) {
    return this.renderPreview(DailyReportTemplate, report);
  }

  previewTestReceipt({ settings, printer }) {
    return this.renderPreview((payload) => TestReceiptTemplate(payload), { settings, printer: printer || {} });
  }
}

module.exports = ReceiptService;
