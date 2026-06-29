const { formatCurrency } = require('../formatting');
const { itemRow, itemsTableHeader, receiptFooter, restaurantHeader } = require('./templateHelpers');

function KitchenTicketTemplate(order) {
  const settings = order.settings || {};
  const shiftLabel = order.shift_label || order.shift || '';
  const lines = [
    ...restaurantHeader(settings, 'تذكرة المطبخ'),
    `رقم الطلب: #${order.id}`,
    `الكاشير: ${order.cashier_name || ''}`,
    `الدوام: ${shiftLabel}`,
    '---',
    itemsTableHeader(['الصنف', 'كمية']),
  ];

  (order.items || []).forEach((item) => {
    lines.push(itemRow([item.product_name, item.quantity]));
  });

  if (order.notes) {
    lines.push('---');
    lines.push(`^"ملاحظات: ${order.notes}"`);
  }

  lines.push('---');
  lines.push('{align: center}');
  lines.push('===');
  return lines.join('\n');
}

module.exports = KitchenTicketTemplate;
