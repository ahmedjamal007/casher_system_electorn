const receiptline = require('receiptline');
const { resolveCommand } = require('./printerProfiles');

let sharp;
let sharpUsable = false;
try {
  sharp = require('sharp');
  // Validate the native binary actually works under this runtime (Electron ABI check)
  // A 1×1 white PNG in base64 — tiny, just enough to prove sharp can process buffers
  const testPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  sharp(testPng).toFormat('png').toBuffer().then(() => { sharpUsable = true; }).catch(() => { sharpUsable = false; });
} catch (_error) {
  sharp = null;
  sharpUsable = false;
}

const THERMAL_CPL = 48;
const THERMAL_ENCODING = 'multilingual';

const svgSharpCommand = Object.assign({}, receiptline.commands.svg, {
  text(text, encoding) {
    let position = this.textPosition;
    const attributes = Object.keys(this.textAttributes).reduce(
      (result, key) => `${result} ${key}="${this.textAttributes[key]}"`,
      ''
    );
    const tspans = this.arrayFrom(text, encoding).reduce((result, character) => {
      const width = this.measureText(character, encoding) * this.textScale;
      const x = Math.floor((position + width / 2) * this.charWidth / this.textScale);
      position += width;
      const escaped = character.replace(/[ &<>]/g, (char) => ({ ' ': '&#xa0;', '&': '&amp;', '<': '&lt;', '>': '&gt;' }[char]));
      return `${result}<tspan${attributes} x="${x}">${escaped}</tspan>`;
    }, '');
    this.textElement += `<text${attributes}>${tspans}</text>`;
    this.textPosition += this.measureText(text, encoding) * this.textScale;
    return '';
  },
});

function buildDisplayConfig(cpl = THERMAL_CPL) {
  return { cpl, encoding: THERMAL_ENCODING };
}

function buildPrinterConfig(profileKey = 'epson', options = {}) {
  return {
    cpl: options.cpl || THERMAL_CPL,
    encoding: THERMAL_ENCODING,
    command: resolveCommand(profileKey),
    cutting: options.cutting !== false,
    spacing: false,
    margin: 0,
    marginRight: 0,
    upsideDown: false,
    gradient: false,
    gamma: 1.8,
  };
}

async function rasterizeToBase64(receiptDocument, printerConfig) {
  if (!sharp) {
    throw new Error('مكتبة sharp غير متوفرة لطباعة النص العربي كصورة.');
  }
  const display = Object.assign({}, printerConfig, { command: svgSharpCommand });
  const svg = receiptline.transform(receiptDocument, display);
  return (await sharp(Buffer.from(svg)).toFormat('png').toBuffer()).toString('base64');
}

async function transformToPrinterCommands(receiptDocument, profileKey = 'epson', options = {}) {
  const printerConfig = buildPrinterConfig(profileKey, options);
  let document = receiptDocument;

  if (options.useImageMode !== false && sharp) {
    try {
      const imageBase64 = await rasterizeToBase64(receiptDocument, printerConfig);
      document = `|{i:${imageBase64}}`;
      sharpUsable = true;
    } catch (_sharpError) {
      // sharp loaded but its native binary is incompatible with this Electron/Node ABI.
      // Fall back to plain ESC/POS text mode — works on all thermal printers.
      sharpUsable = false;
      document = receiptDocument;
    }
  }

  return receiptline.transform(document, printerConfig);
}

function transformToSvg(receiptDocument, cpl = THERMAL_CPL) {
  return receiptline.transform(receiptDocument, buildDisplayConfig(cpl));
}

function toBinaryBuffer(output) {
  if (Buffer.isBuffer(output)) return output;
  return Buffer.from(String(output), 'binary');
}

module.exports = {
  THERMAL_CPL,
  buildDisplayConfig,
  buildPrinterConfig,
  toBinaryBuffer,
  transformToPrinterCommands,
  transformToSvg,
};
