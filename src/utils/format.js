export function formatCurrency(value) {
  return `${Number(value || 0).toLocaleString('ar-SD')} ج.س`;
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('ar-SD', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export const paymentMethods = [
  { value: 'cash', label: 'نقدي' },
  { value: 'bankk', label: 'بنك الخرطوم' },
  { value: 'fwary', label: 'فوري' },
];

export const shiftOptions = [
  { value: 'full', label: 'دوام كامل' },
  { value: 'morning', label: 'دوام الصباح' },
  { value: 'evening', label: 'دوام المساء' },
];

export function paymentLabel(value) {
  return paymentMethods.find((method) => method.value === value)?.label || value;
}

export function shiftLabel(value) {
  return shiftOptions.find((shift) => shift.value === value)?.label || value;
}
