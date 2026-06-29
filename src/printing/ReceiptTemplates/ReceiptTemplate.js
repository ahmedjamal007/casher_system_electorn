const { formatCurrency, formatDate, formatTime } = require('../formatting');
const {
  itemRow,
  itemsTableHeader,
  receiptFooter,
  restaurantHeader,
  totalLine,
} = require('./templateHelpers');

function ReceiptTemplate(order, subtitle = 'فاتورة مبيعات') {
  const settings = order.settings || {};
  const paymentLabel = order.payment_label || order.payment_method || '';
  const shiftLabel = order.shift_label || order.shift || '';

  const lines = [
    ...restaurantHeader(settings, subtitle),
    `dsadasب: #${order.id}`,
    `التاريخ: ${formatDate(order.created_at)}`,
    `الوقت: ${formatTime(order.created_at)}`,
    `الكاشير: ${order.cashier_name || ''}`,
    `الدوام: ${shiftLabel}`,
    `الدفع: ${paymentLabel}`,
    '---',
    itemsTableHeader(['الصنف', 'كمية', 'سعر', 'إجمالي']),
  ];

  (order.items || []).forEach((item) => {
    lines.push(
      itemRow([
        item.product_name,
        item.quantity,
        formatCurrency(item.price),
        formatCurrency(item.price * item.quantity),
      ])
    );
  });

  lines.push('---');
  if (order.notes) {
    lines.push(`ملاحظات: ${order.notes}`);
    lines.push('---');
  }
  lines.push(totalLine('الإجمالي', order.total_amount));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = ReceiptTemplate;
