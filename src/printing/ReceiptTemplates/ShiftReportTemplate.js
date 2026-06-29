const { formatCurrency } = require('../formatting');
const { itemRow, itemsTableHeader, receiptFooter, restaurantHeader, totalLine } = require('./templateHelpers');

function ShiftReportTemplate(report) {
  const settings = report.settings || {};
  const lines = [
    ...restaurantHeader(settings, 'تقرير إغلاق الوردية'),
    `التاريخ: ${report.date || ''}`,
    `الكاشير: ${report.cashier?.name || ''}`,
    `الدوام: ${report.shift_label || report.shift || ''}`,
    `عدد الطلبات: ${report.totals?.orders_count || 0}`,
    '---',
    `نقدي: ${formatCurrency(report.totals?.cash_total)}`,
    `بنك الخرطوم: ${formatCurrency(report.totals?.bankk_total)}`,
    `فوري: ${formatCurrency(report.totals?.fwary_total)}`,
    '---',
    itemsTableHeader(['الصنف', 'كمية', 'إجمالي']),
  ];

  (report.items || []).forEach((item) => {
    lines.push(itemRow([item.name, item.quantity, formatCurrency(item.total)]));
  });

  lines.push('---');
  lines.push(totalLine('إجمالي الوردية', report.totals?.total_amount || 0));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = ShiftReportTemplate;
