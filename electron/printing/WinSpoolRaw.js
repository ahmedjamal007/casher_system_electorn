const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);
const RAW_SCRIPT = path.join(__dirname, 'WinSpoolRaw.ps1');

async function sendRawJob(printerName, dataBuffer) {
  if (process.platform !== 'win32') {
    throw new Error('الطباعة المباشرة متاحة على Windows فقط.');
  }
  if (!printerName) {
    throw new Error('لم يتم تحديد طابعة.');
  }

  const tempFile = path.join(os.tmpdir(), `pos-receipt-${Date.now()}-${Math.random().toString(16).slice(2)}.bin`);
  fs.writeFileSync(tempFile, dataBuffer);

  try {
    await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', RAW_SCRIPT, '-PrinterName', printerName, '-FilePath', tempFile],
      { windowsHide: true, timeout: 30000 }
    );
    return true;
  } finally {
    try {
      fs.unlinkSync(tempFile);
    } catch (_error) {
      // ignore cleanup errors
    }
  }
}

module.exports = {
  sendRawJob,
};
