import React from 'react';
import { Lock } from 'lucide-react';
import {
  buildGeneralWhatsAppUrl,
  OWNER_NAME,
  SHOP_LOCATION,
  SHOP_NAME,
  SHOP_PHONE,
} from '../utils/catalogLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-[#8B5E3C]/15 py-10 pb-24 sm:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="text-lg font-bold text-[#222222]">{SHOP_NAME}</div>
          <div className="text-sm text-[#222222]/80">{SHOP_LOCATION}</div>
          <div className="text-sm text-[#222222]/75">Owner: {OWNER_NAME}</div>
          <div className="text-sm text-[#222222]/75">Phone: {SHOP_PHONE}</div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span>WhatsApp</span>
          </a>

          <a
            href="#/owner"
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#8B5E3C]/30 text-[#8B5E3C] hover:bg-[#8B5E3C]/10 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Owner login</span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 pt-5 border-t border-[#8B5E3C]/10 text-xs text-[#222222]/60">
        © {SHOP_NAME}
      </div>
    </footer>
  );
};
