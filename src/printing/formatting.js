function formatCurrency(value) {
  return `${Number(value || 0).toLocaleString('ar-SD')} ج.س`;
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('ar-SD', { dateStyle: 'medium' }).format(new Date(value));
}

function formatTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('ar-SD', { timeStyle: 'short' }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('ar-SD', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function escapeReceiptLine(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}');
}

module.exports = {
  escapeReceiptLine,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
};
