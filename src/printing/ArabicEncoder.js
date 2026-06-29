/**
 * arabicEncoderSimple.js
 * 
 * For Epson TM-T20II with WPC1256 support
 * The printer firmware handles Arabic character shaping automatically.
 * We just need to:
 * 1. Detect Arabic text
 * 2. Reverse it for RTL display (printer prints L→R)
 * 3. Encode to CP1256
 */

'use strict';

let iconv;
try {
  iconv = require('iconv-lite');
} catch (_e) {
  iconv = null;
}

// ESC/POS Code-Page Command
const ESC_T_CP1256 = '\x1b\x74\x32'; // ESC t 50 → WPC1256 (Windows Arabic)
const ESC_T_CP437  = '\x1b\x74\x00'; // ESC t 0  → PC437 (restore Latin default)

// Arabic Unicode ranges
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

function containsArabic(str) {
  return ARABIC_RE.test(str);
}

/**
 * Reverse a string for RTL display on LTR printer
 * The printer prints L→R, so Arabic must be sent in visual (reversed) order
 */
function reverseForRTL(text) {
  // Split by words (Arabic words separated by spaces)
  const words = text.split(/(\s+)/);
  
  return words.map(word => {
    // If it's whitespace, keep as-is
    if (/^\s+$/.test(word)) {
      return word;
    }
    // If it's Arabic, reverse the word
    if (ARABIC_RE.test(word)) {
      return [...word].reverse().join('');
    }
    // Otherwise keep as-is
    return word;
  }).reverse().join('');
}

/**
 * Encode a line of Arabic text for ESC/POS printing
 * 
 * Returns binary string with:
 *   - ESC t 50  (switch to WPC1256)
 *   - CP1256-encoded bytes
 *   - ESC t 0   (restore PC437)
 */
function encodeLineForPrinter(line) {
  if (!iconv || !containsArabic(line)) {
    return null; // Let receiptline handle it
  }

  try {
    // Reverse for RTL display
    const reversed = reverseForRTL(line);
    
    // Encode to CP1256
    const encoded = iconv.encode(reversed, 'cp1256');

    // Convert Buffer to binary string (receiptline convention)
    let binary = '';
    for (let i = 0; i < encoded.length; i++) {
      binary += String.fromCharCode(encoded[i]);
    }

    return ESC_T_CP1256 + binary + ESC_T_CP437;
  } catch (err) {
    console.error('Arabic encoding error:', err.message);
    return null;
  }
}

/**
 * Build a complete ESC/POS line with alignment
 * align: 0 = left, 1 = center, 2 = right
 */
function buildArabicLine(text, align = 1) {
  const encoded = encodeLineForPrinter(text);
  if (!encoded) return null;

  // ESC a n — Select justification: 0=left, 1=center, 2=right
  return '\x1b\x61' + String.fromCharCode(align) + encoded + '\x0a';
}

module.exports = {
  containsArabic,
  reverseForRTL,
  encodeLineForPrinter,
  buildArabicLine,
  ESC_T_CP1256,
  ESC_T_CP437,
};