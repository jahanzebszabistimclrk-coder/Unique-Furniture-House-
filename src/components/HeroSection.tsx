import React from 'react';
import { buildGeneralWhatsAppUrl } from '../utils/catalogLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

export const HeroSection: React.FC = () => {
  return (
    <section
      id="top"
      className="bg-warm-hero border-b border-[#8B5E3C]/12 py-12 sm:py-16 md:py-20"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#222222] tracking-tight leading-tight">
          Furniture &amp; Foam Products in Larkana
        </h1>

        <p className="mt-4 text-base sm:text-lg text-[#222222]/80 max-w-xl mx-auto">
          See our products and message us on WhatsApp.
        </p>

        <div className="mt-8 flex items-center justify-center">
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[52px] px-7 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-base font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#222222]"
          >
            <WhatsAppIcon className="w-5 h-5 shrink-0" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
};
