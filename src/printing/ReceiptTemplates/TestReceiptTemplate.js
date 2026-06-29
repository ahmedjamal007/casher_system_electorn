const { formatCurrency, formatDate, formatTime } = require('../formatting');
const { itemRow, receiptFooter, restaurantHeader, totalLine } = require('./templateHelpers');

function TestReceiptTemplate({ settings = {}, printer = {} }) {
  const lines = [
    ...restaurantHeader(settings, 'إيصال اختبار'),
    '{align: center}',
    'Arabic Test',
    'اختبار الطباعة العربية',
    'English Test',
    '---',
    itemRow(['Sample Item / صنف تجريبي', '1', formatCurrency(1000)]),
    '---',
    `التاريخ: ${formatDate(new Date())}`,
    `الوقت: ${formatTime(new Date())}`,
    `الطابعة: ${printer.displayName || printer.name || 'غير محددة'}`,
    totalLine('الإجمالي', 1000),
    ...receiptFooter(settings),
  ];
  return lines.join('\n');
}

module.exports = TestReceiptTemplate;
