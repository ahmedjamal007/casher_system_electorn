const ArabicEncoder = require('./ArabicEncoder');

// Test 1: Check if Arabic is detected
console.log('Test 1 - Contains Arabic:', ArabicEncoder.containsArabic('اسم المقهي'));

// Test 2: Reverse for RTL
const reversed = ArabicEncoder.reverseForRTL('اسم المقهي');
console.log('Test 2 - Reversed:', reversed);

// Test 3: Encode line for printer
const encoded = ArabicEncoder.encodeLineForPrinter('اسم المقهي');
console.log('Test 3 - Encoded:', encoded);
console.log('Test 3 - Encoded (hex):', Buffer.from(encoded, 'binary').toString('hex'));

// Test 4: Build full line
const fullLine = ArabicEncoder.buildArabicLine('اسم المقهي', 1);
console.log('Test 4 - Full line:', fullLine);
console.log('Test 4 - Full line (hex):', Buffer.from(fullLine, 'binary').toString('hex'));