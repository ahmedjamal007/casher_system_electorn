const { formatCurrency } = require('../formatting');
const { itemRow, itemsTableHeader, receiptFooter, restaurantHeader, sectionTitle, totalLine } = require('./templateHelpers');

function MonthlyReportTemplate(report) {
  const settings = report.settings || {};
  const lines = [
    ...restaurantHeader(settings, 'تقرير مبيعات شهري'),
    `الشهر: ${report.periodLabel || report.month || ''}`,
    `عدد الطلبات: ${report.totals?.orders_count || 0}`,
    '---',
    `نقدي: ${formatCurrency(report.totals?.cash_total)}`,
    `بنك الخرطوم: ${formatCurrency(report.totals?.bankk_total)}`,
    `فوري: ${formatCurrency(report.totals?.fwary_total)}`,
    ...sectionTitle('أفضل الأصناف'),
    itemsTableHeader(['الصنف', 'كمية', 'إجمالي']),
  ];

  (report.topProducts || []).forEach((item) => {
    lines.push(itemRow([item.name, item.quantity, formatCurrency(item.total)]));
  });

  lines.push('---');
  lines.push(totalLine('إجمالي الشهر', report.totals?.total_amount || 0));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = MonthlyReportTemplate;
