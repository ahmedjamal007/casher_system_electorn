const { formatCurrency, formatDate, formatTime } = require('../formatting');
const {
  itemRow,
  itemsTableHeader,
  receiptFooter,
  restaurantHeader,
  totalLine,
} = require('./templateHelpers');

function RefundReceiptTemplate(order) {
  const settings = order.settings || {};
  const paymentLabel = order.payment_label || order.payment_method || '';
  const lines = [
    ...restaurantHeader(settings, 'إيصال استرجاع'),
    `رقم الطلب: #${order.id}`,
    `التاريخ: ${formatDate(order.created_at)}`,
    `الوقت: ${formatTime(order.created_at)}`,
    `الكاشير: ${order.cashier_name || ''}`,
    `الدفع: ${paymentLabel}`,
    '---',
    itemsTableHeader(['الصنف', 'كمية', 'إجمالي']),
  ];

  (order.items || []).forEach((item) => {
    lines.push(itemRow([item.product_name, item.quantity, formatCurrency(item.price * item.quantity)]));
  });

  lines.push('---');
  lines.push(totalLine('المبلغ المسترجع', order.total_amount));
  lines.push(...receiptFooter(settings));
  return lines.join('\n');
}

module.exports = RefundReceiptTemplate;
