const PROFILES = {
  auto: { command: 'epson', label: 'تلقائي' },
  epson: { command: 'epson', label: 'Epson ESC/POS' },
  escpos: { command: 'escpos', label: 'Generic ESC/POS' },
  generic: { command: 'generic', label: 'Generic (Experimental)' },
  citizen: { command: 'citizen', label: 'Citizen' },
  star: { command: 'starsbcs', label: 'Star' },
  xprinter: { command: 'escpos', label: 'XPrinter' },
  bixolon: { command: 'escpos', label: 'Bixolon' },
  sunmi: { command: 'escpos', label: 'Sunmi' },
};

const PROFILE_OPTIONS = Object.entries(PROFILES).map(([value, meta]) => ({
  value,
  label: meta.label,
}));

function resolveCommand(profileKey = 'auto') {
  return PROFILES[profileKey]?.command || PROFILES.epson.command;
}

function detectPrinterType(printer = {}) {
  const text = [printer.name, printer.displayName, printer.description, printer.driverName, printer.options?.['printer-make-and-model']]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/pdf|xps|onenote|fax|document writer|microsoft print|print to file|save to/i.test(text)) {
    return { kind: 'virtual', profile: 'auto', label: 'افتراضي / PDF' };
  }
  if (/epson|tm-t|tm t|tm-m|tm-u/i.test(text)) {
    return { kind: 'thermal', profile: 'epson', label: 'Epson ESC/POS' };
  }
  if (/star|tsp|mc-print|mcp/i.test(text)) {
    return { kind: 'thermal', profile: 'star', label: 'Star' };
  }
  if (/citizen|ct-s/i.test(text)) {
    return { kind: 'thermal', profile: 'citizen', label: 'Citizen' };
  }
  if (/bixolon|xprinter|sunmi|pos-80|pos80|receipt|thermal|esc\/pos/i.test(text)) {
    return { kind: 'thermal', profile: 'escpos', label: 'Generic ESC/POS' };
  }
  return { kind: 'unknown', profile: 'escpos', label: 'غير معروف' };
}

function isVirtualPrinterName(text = '') {
  return /pdf|xps|onenote|fax|document writer|microsoft print|print to file|save to/i.test(String(text));
}

module.exports = {
  PROFILE_OPTIONS,
  PROFILES,
  detectPrinterType,
  isVirtualPrinterName,
  resolveCommand,
};
