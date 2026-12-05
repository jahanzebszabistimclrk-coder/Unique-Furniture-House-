import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import { SHOP_LOCATION, SHOP_NAME, SHOP_PHONE } from '../../utils/catalogLogic';

interface OwnerQrModalProps {
  open: boolean;
  publicUrl: string;
  onClose: () => void;
}

export const OwnerQrModal: React.FC<OwnerQrModalProps> = ({ open, publicUrl, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(publicUrl, {
      width: 320,
      margin: 2,
      color: {
        dark: '#222222',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, publicUrl]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shop QR Code"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-xl border border-[#8B5E3C]/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 no-print">
          <h3 className="text-lg font-bold text-[#222222]">Shop QR Code</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="w-10 h-10 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#8B5E3C]/15">
          <div className="text-base font-bold text-[#8B5E3C]">{SHOP_NAME}</div>
          <div className="text-xs text-[#222222]/70 mb-3">{SHOP_LOCATION}</div>

          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Code for ${SHOP_NAME}`}
              className="w-56 h-56 mx-auto rounded-xl bg-white p-2 border border-neutral-200"
            />
          ) : (
            <div className="w-56 h-56 mx-auto rounded-xl bg-white flex items-center justify-center text-sm text-neutral-500">
              Generating QR...
            </div>
          )}

          <div className="mt-3 text-xs font-medium text-[#222222]/75 break-all">{publicUrl}</div>
          <div className="mt-1 text-sm font-semibold text-[#222222]">WhatsApp / Call: {SHOP_PHONE}</div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print mt-5 w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#8B5E3C] hover:opacity-90 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print QR Code</span>
        </button>
      </div>
    </div>
  );
};
