/**
 * Test script to diagnose Arabic printing issues.
 * Tests both image mode (sharp) and text mode (ESC/POS) paths.
 */
const receiptline = require('receiptline');

// Test 1: ReceiptLine SVG output with Arabic
console.log('=== Test 1: ReceiptLine SVG with Arabic ===');
const doc = '{align:center}\n' +
  '^^"لون المقهى"\n' +
  'الخرطوم\n' +
  '0912300000\n' +
  '---\n' +
  'رقم الطلب: #123\n' +
  'اسم الصنف: قهوة\n' +
  '---\n' +
  'شكراً لزيارتكم\n' +
  '===';

const svg = receiptline.transform(doc, { cpl: 48, encoding: 'multilingual' });
const svgHasArabic = /[\u0600-\u06FF\uFE70-\uFEFF]/.test(svg);
const svgHasQMark = svg.includes('>?<') || svg.includes('?>');
console.log('  SVG contains Arabic Unicode:', svgHasArabic);
console.log('  SVG contains question marks in text:', svgHasQMark);

// Test 2: ReceiptLine ESC/POS output with Arabic
console.log('\n=== Test 2: ReceiptLine ESC/POS (text mode) with Arabic ===');
const escpos = receiptline.transform(doc, { cpl: 48, encoding: 'multilingual', command: 'epson' });
const escposBytes = Buffer.from(escpos, 'binary');
const qmarkCount = Array.from(escposBytes).filter(b => b === 0x3f).length;
const arabicInEscpos = /[\u0600-\u06FF\uFE70-\uFEFF]/.test(escpos);
console.log('  ESC/POS contains Arabic:', arabicInEscpos);
console.log('  ESC/POS 0x3F (?) count:', qmarkCount);
console.log('  Conclusion:', qmarkCount > 5 ? 'ARABIC LOST IN TEXT MODE - this is the bug!' : 'Text mode OK');

// Test 3: Try sharp image mode
console.log('\n=== Test 3: Sharp image mode ===');
let sharp;
try {
  sharp = require('sharp');
  console.log('  Sharp loaded: YES');
} catch (e) {
  console.log('  Sharp loaded: NO -', e.message);
}

if (sharp) {
  // Build the same SVG command used in ReceiptRenderer.js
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

  const display = { cpl: 48, encoding: 'multilingual', command: svgSharpCommand };
  const svgForSharp = receiptline.transform(doc, display);
  
  console.log('  SVG for sharp contains Arabic:', /[\u0600-\u06FF\uFE70-\uFEFF]/.test(svgForSharp));
  console.log('  SVG for sharp contains ?:', svgForSharp.includes('>?<'));
  
  // Check what arrayFrom does with Arabic
  console.log('\n=== Test 4: ReceiptLine arrayFrom behavior ===');
  const baseCmd = receiptline.commands.svg;
  if (baseCmd && typeof baseCmd.arrayFrom === 'function') {
    const testStr = 'لون المقهى';
    const arr = baseCmd.arrayFrom(testStr, 'multilingual');
    console.log('  arrayFrom("لون المقهى", "multilingual"):', JSON.stringify(arr));
    const hasArabicChars = arr.some(ch => /[\u0600-\u06FF]/.test(ch));
    console.log('  Array contains Arabic chars:', hasArabicChars);
  } else {
    console.log('  arrayFrom not directly accessible');
  }

  // Try sharp rendering
  sharp(Buffer.from(svgForSharp))
    .toFormat('png')
    .toBuffer()
    .then(buf => {
      console.log('\n=== Test 5: Sharp PNG rendering ===');
      console.log('  PNG size:', buf.length, 'bytes');
      console.log('  Sharp rendering: SUCCESS');
      
      // Now test the full pipeline as ReceiptRenderer does
      const printerConfig = { cpl: 48, encoding: 'multilingual', command: 'epson' };
      const imageDoc = `|{i:${buf.toString('base64')}}`;
      const imageEscpos = receiptline.transform(imageDoc, printerConfig);
      const imageBuf = Buffer.from(imageEscpos, 'binary');
      console.log('  Image-mode ESC/POS size:', imageBuf.length, 'bytes');
      console.log('  Image-mode ? count:', Array.from(imageBuf).filter(b => b === 0x3f).length);
      console.log('\n  CONCLUSION: Image mode', imageBuf.length > 100 ? 'PRODUCES OUTPUT' : 'FAILED');
    })
    .catch(err => {
      console.log('\n=== Test 5: Sharp PNG rendering ===');
      console.log('  Sharp rendering FAILED:', err.message);
      console.log('  CONCLUSION: Image mode is BROKEN, falling back to text mode which loses Arabic');
    });
}
