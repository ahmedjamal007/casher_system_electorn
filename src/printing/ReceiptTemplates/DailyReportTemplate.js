const { formatCurrency } = require('../formatting');
const {
  itemRow,
  itemsTableHeader,
  receiptFooter,
  restaurantHeader,
  sectionTitle,
  totalLine,
} = require('./templateHelpers');

function DailyReportTemplate(report) {
  const settings = report.settings || {};
  const lines = [
    ...restaurantHeader(settings, 'تقرير مبيعات يومية'),
    `التاريخ: ${report.date || ''}`,
    `الكاشير: ${report.cashier?.name || ''}`,
    `الدوام: ${report.shift_label || report.shift || ''}`,
    `عدد الطلبات: ${report.totals?.orders_count || 0}`,
    '---',
    `نقدي: ${formatCurrency(report.totals?.cash_total)}`,
    `بنك الخرطوم: ${formatCurrency(report.totals?.bankk_total)}`,
    `فوري: ${formatCurrency(report.totals?.fwary_total)}`,
    ...sectionTitle('المبيعات حسب الصنف'),
    itemsTableHeader(['الصنف', 'كمية', 'إجمالي']),
  ];

  (report.items || []).forEach((item) => {
    lines.push(itemRow([item.name, item.quantity, formatCurrency(item.total)]));
  });

  lines.push(...sectionTitle('الطلبات'));
  lines.push(itemsTableHeader(['رقم', 'دفع', 'إجمالي']));
  (report.orders || []).forEach((order) => {
    lines.push(itemRow([`#${order.id}`, order.payment_label || order.payment_method, formatCurrency(order.total_amount)]));
  });

  lines.push('---');
  lines.push(totalLine('الإجمالي', report.totals?.total_amount || 0));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = DailyReportTemplate;
