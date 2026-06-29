import { useEffect, useState } from 'react';

export default function ReceiptPreview({ svg, title = 'معاينة الإيصال', onClose }) {
  const [previewSvg, setPreviewSvg] = useState(svg || '');

  useEffect(() => {
    setPreviewSvg(svg || '');
  }, [svg]);

  if (!previewSvg) {
    return <div className="receipt-preview-empty">لا توجد معاينة متاحة.</div>;
  }

  return (
    <div className="receipt-preview-panel">
      <div className="receipt-preview-header">
        <h3>{title}</h3>
        {onClose ? (
          <button className="ghost-button small" type="button" onClick={onClose}>
            إغلاق
          </button>
        ) : null}
      </div>
      <div className="receipt-preview-scroll" dir="rtl">
        <div className="receipt-preview-paper" dangerouslySetInnerHTML={{ __html: previewSvg }} />
      </div>
    </div>
  );
}
