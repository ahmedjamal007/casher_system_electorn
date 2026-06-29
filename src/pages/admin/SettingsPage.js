import { ImagePlus, MapPin, Phone, Printer, RefreshCw, Save, Store, TestTube2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import posApi from '../../services/posApi';
import ReceiptPreview from '../../printing/ReceiptPreview';

const emptySettings = {
  restaurantName: '',
  restaurantAddress: 'الخرطوم',
  deliveryPhone: '0912300000',
  receiptFooter: 'شكراً لزيارتكم',
  restaurantLogo: '',
};

const emptyPrinterSettings = {
  receiptPrinterName: '',
  printerProfile: 'auto',
  autoDetectEnabled: true,
};

const profileOptions = [
  { value: 'auto', label: 'تلقائي' },
  { value: 'epson', label: 'Epson ESC/POS' },
  { value: 'escpos', label: 'Generic ESC/POS' },
  { value: 'generic', label: 'Generic (Experimental)' },
  { value: 'citizen', label: 'Citizen' },
  { value: 'star', label: 'Star' },
  { value: 'xprinter', label: 'XPrinter' },
  { value: 'bixolon', label: 'Bixolon' },
  { value: 'sunmi', label: 'Sunmi' },
];

function logoSrc(path) {
  if (!path) return '';
  return `file:///${path.replace(/\\/g, '/')}`;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(emptySettings);
  const [printerSettings, setPrinterSettings] = useState(emptyPrinterSettings);
  const [printers, setPrinters] = useState([]);
  const [previewSvg, setPreviewSvg] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    Promise.all([posApi.settings.get(), posApi.printing.getPrinterSettings(), posApi.printing.listPrinters()]).then(
      ([loadedSettings, loadedPrinterSettings, loadedPrinters]) => {
        setSettings({ ...emptySettings, ...loadedSettings });
        setPrinterSettings({ ...emptyPrinterSettings, ...loadedPrinterSettings });
        setPrinters(loadedPrinters || []);
      }
    );
  }, []);

  async function refreshPrinters() {
    setMessage('');
    try {
      const loadedPrinters = await posApi.printing.listPrinters();
      setPrinters(loadedPrinters || []);
      setMessage('تم تحديث قائمة الطابعات.');
    } catch (error) {
      setMessage(error.message || 'Could not refresh printers');
    }
  }

  async function pickLogo() {
    setMessage('');
    try {
      const path = await posApi.settings.pickLogo();
      if (path) setSettings((current) => ({ ...current, restaurantLogo: path }));
    } catch (error) {
      setMessage(error.message || 'Could not choose logo');
    }
  }

  async function saveSettings(event) {
    event.preventDefault();
    setMessage('');
    const restaurantAddress = settings.restaurantAddress.trim();
    const deliveryPhone = settings.deliveryPhone.trim();
    const receiptFooter = settings.receiptFooter.trim() || emptySettings.receiptFooter;

    if (!restaurantAddress) {
      setMessage('Restaurant address is required.');
      return;
    }
    if (restaurantAddress.length > 255) {
      setMessage('Restaurant address must be 255 characters or fewer.');
      return;
    }
    if (!/^\d{9,15}$/.test(deliveryPhone)) {
      setMessage('Delivery phone must contain numbers only, from 9 to 15 digits.');
      return;
    }

    try {
      const saved = await posApi.settings.update({ ...settings, restaurantAddress, deliveryPhone, receiptFooter });
      const savedPrinterSettings = await posApi.printing.updatePrinterSettings(printerSettings);
      setSettings({ ...emptySettings, ...saved });
      setPrinterSettings({ ...emptyPrinterSettings, ...savedPrinterSettings });
      setMessage('تم حفظ إعدادات المطعم والطابعة.');
    } catch (error) {
      setMessage(error.message || 'Could not save settings');
    }
  }

  async function testPrint() {
    setMessage('');
    try {
      await posApi.printing.updatePrinterSettings(printerSettings);
      await posApi.printing.testPrint();
      setMessage('تم إرسال إيصال الاختبار إلى الطابعة.');
    } catch (error) {
      setMessage(error.message || 'Could not print test receipt');
    }
  }

  async function previewTestReceipt() {
    setMessage('');
    try {
      const preview = await posApi.printing.previewTest();
      setPreviewSvg(preview.svg || '');
    } catch (error) {
      setMessage(error.message || 'Could not preview test receipt');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Settings</span>
          <h1>Restaurant & Printer Settings</h1>
        </div>
      </div>

      <section className="content-panel">
        <form className="crud-form" onSubmit={saveSettings}>
          <div className="restaurant-settings-layout">
            <div className="logo-picker">
              <div className="logo-preview">
                {settings.restaurantLogo ? (
                  <img src={logoSrc(settings.restaurantLogo)} alt="Restaurant logo" />
                ) : (
                  <ImagePlus size={38} />
                )}
              </div>
              <button className="ghost-button" type="button" onClick={pickLogo}>
                <ImagePlus size={17} />
                Choose logo
              </button>
              {settings.restaurantLogo ? (
                <button
                  className="ghost-button danger"
                  type="button"
                  onClick={() => setSettings((current) => ({ ...current, restaurantLogo: '' }))}
                >
                  <X size={17} />
                  Remove logo
                </button>
              ) : null}
            </div>

            <div className="form-grid restaurant-info-grid">
              <label>
                <span>Restaurant Name</span>
                <div className="field-with-icon">
                  <Store size={17} />
                  <input
                    value={settings.restaurantName}
                    onChange={(event) => setSettings((current) => ({ ...current, restaurantName: event.target.value }))}
                    placeholder="لون المقهى"
                  />
                </div>
              </label>
              <label>
                <span>Restaurant Address</span>
                <div className="field-with-icon">
                  <MapPin size={17} />
                  <input
                    required
                    maxLength={255}
                    value={settings.restaurantAddress}
                    onChange={(event) => setSettings((current) => ({ ...current, restaurantAddress: event.target.value }))}
                    placeholder="الخرطوم"
                  />
                </div>
              </label>
              <label>
                <span>Delivery Phone Number</span>
                <div className="field-with-icon">
                  <Phone size={17} />
                  <input
                    inputMode="numeric"
                    pattern="[0-9]{9,15}"
                    minLength={9}
                    maxLength={15}
                    required
                    value={settings.deliveryPhone}
                    onChange={(event) =>
                      setSettings((current) => ({ ...current, deliveryPhone: event.target.value.replace(/\D/g, '') }))
                    }
                    placeholder="0912300000"
                  />
                </div>
              </label>
              <label>
                <span>Receipt Footer</span>
                <input
                  value={settings.receiptFooter}
                  onChange={(event) => setSettings((current) => ({ ...current, receiptFooter: event.target.value }))}
                  placeholder="شكراً لزيارتكم"
                />
              </label>
            </div>
          </div>

          <div className="settings-section-divider" />
          <div className="page-header compact">
            <div>
              <span className="eyebrow">Printer Management</span>
              <h2>Receipt Printer</h2>
            </div>
            <button className="ghost-button small" type="button" onClick={refreshPrinters}>
              <RefreshCw size={16} />
              Refresh Printers
            </button>
          </div>

          <div className="form-grid printer-settings-grid">
            <label>
              <span>Receipt Printer</span>
              <div className="field-with-icon">
                <Printer size={17} />
                <select
                  value={printerSettings.receiptPrinterName}
                  onChange={(event) =>
                    setPrinterSettings((current) => ({ ...current, receiptPrinterName: event.target.value }))
                  }
                >
                  <option value="">Default Windows Printer</option>
                  {printers.map((printer) => (
                    <option key={printer.name} value={printer.name}>
                      {printer.displayName}
                      {printer.isDefault ? ' (Default)' : ''} — {printer.detectedLabel}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            <label>
              <span>Printer Profile</span>
              <select
                value={printerSettings.printerProfile}
                onChange={(event) => setPrinterSettings((current) => ({ ...current, printerProfile: event.target.value }))}
              >
                {profileOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={Boolean(printerSettings.autoDetectEnabled)}
                onChange={(event) =>
                  setPrinterSettings((current) => ({ ...current, autoDetectEnabled: event.target.checked }))
                }
              />
              <span>Auto detect printer profile</span>
            </label>
          </div>

          <div className="printer-list-panel">
            {printers.length ? (
              printers.map((printer) => (
                <div key={printer.name} className="printer-list-item">
                  <strong>{printer.displayName}</strong>
                  <span>{printer.detectedLabel}</span>
                  <span>{printer.isDefault ? 'افتراضية' : 'متاحة'}</span>
                </div>
              ))
            ) : (
              <div className="pos-message">No physical printers detected yet. Connect a printer and click Refresh.</div>
            )}
          </div>

          <div className="form-actions">
            <button className="primary-button small" type="submit">
              <Save size={17} />
              Save
            </button>
            <button className="ghost-button small" type="button" onClick={previewTestReceipt}>
              Preview Test Receipt
            </button>
            <button className="ghost-button small" type="button" onClick={testPrint}>
              <TestTube2 size={17} />
              Print Test Receipt
            </button>
          </div>
          {message ? <div className="pos-message">{message}</div> : null}
        </form>
      </section>

      {previewSvg ? (
        <section className="content-panel">
          <ReceiptPreview svg={previewSvg} title="معاينة إيصال الاختبار" onClose={() => setPreviewSvg('')} />
        </section>
      ) : null}
    </div>
  );
}
