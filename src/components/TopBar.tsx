import React from 'react';
import { buildGeneralWhatsAppUrl, SHOP_NAME, SHOP_SUBTITLE } from '../utils/catalogLogic';
import { ShopLogoMark, WhatsAppIcon } from './WhatsAppIcon';

interface TopBarProps {
  logoImage?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ logoImage }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm shadow-sm border-b border-[#8B5E3C]/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <a
          href="#top"
          className="flex items-center gap-2 sm:gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-[#8B5E3C] rounded-lg"
        >
          {logoImage ? (
            <img
              src={logoImage}
              alt={`${SHOP_NAME} logo`}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-[#8B5E3C]/20 shrink-0 bg-[#FAF7F2]"
            />
          ) : (
            <ShopLogoMark className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-[#222222] truncate leading-tight">
              {SHOP_NAME}
            </div>
            <div className="text-[11px] sm:text-xs font-medium text-[#8B5E3C] leading-tight">
              {SHOP_SUBTITLE}
            </div>
          </div>
        </a>

        <a
          href={buildGeneralWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#222222]"
        >
          <WhatsAppIcon className="w-4 h-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
      </div>
    </header>
  );
};
