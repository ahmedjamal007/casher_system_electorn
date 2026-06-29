const { escapeReceiptLine, formatCurrency } = require('../formatting');

function restaurantHeader(settings = {}, subtitle = '') {
  const name = escapeReceiptLine(settings.restaurantName || settings.restaurant_name || 'لون المقهى');
  const address = escapeReceiptLine(settings.restaurantAddress || settings.restaurant_address || 'الخرطوم');
  const phone = escapeReceiptLine(settings.deliveryPhone || settings.delivery_phone || '0912300000');
  const lines = [
    '{align: center}',
    `^^"${name}"`,
    address,
    `توصيل: ${phone}`,
  ];
  if (subtitle) lines.push(escapeReceiptLine(subtitle));
  lines.push('---');
  return lines;
}

function receiptFooter(settings = {}) {
  const footer = escapeReceiptLine(settings.receiptFooter || settings.receipt_footer || 'شكراً لزيارتكم');
  return ['---', '{align: center}', footer, '==='];
}

function itemsTableHeader(columns) {
  return columns.map((col) => escapeReceiptLine(col)).join(' | ');
}

function itemRow(cells) {
  return cells.map((cell) => escapeReceiptLine(String(cell))).join(' | ');
}

function totalLine(label, amount) {
  return `^"${escapeReceiptLine(label)}" | ^"${escapeReceiptLine(formatCurrency(amount))}"`;
}

function sectionTitle(title) {
  return ['---', '{align: right}', `^"${escapeReceiptLine(title)}"`];
}

module.exports = {
  itemRow,
  itemsTableHeader,
  receiptFooter,
  restaurantHeader,
  sectionTitle,
  totalLine,
};
