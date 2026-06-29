const { formatCurrency } = require('../formatting');
const { itemRow, itemsTableHeader, receiptFooter, restaurantHeader, totalLine } = require('./templateHelpers');

function CashierReportTemplate(report) {
  const settings = report.settings || {};
  const lines = [
    ...restaurantHeader(settings, 'تقرير الكاشير'),
    `الكاشير: ${report.cashier?.name || ''}`,
    `الفترة: ${report.periodLabel || ''}`,
    `عدد الطلبات: ${report.totals?.orders_count || 0}`,
    '---',
    itemsTableHeader(['طريقة الدفع', 'عدد', 'إجمالي']),
  ];

  (report.paymentBreakdown || []).forEach((row) => {
    lines.push(itemRow([row.label || row.method, row.count, formatCurrency(row.total)]));
  });

  lines.push('---');
  lines.push(totalLine('الإجمالي', report.totals?.total_amount || 0));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = CashierReportTemplate;
