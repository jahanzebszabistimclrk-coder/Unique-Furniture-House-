import React from 'react';
import { buildGeneralWhatsAppUrl } from '../utils/catalogLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

export const FloatingWhatsApp: React.FC = () => {
  return (
    <a
      href={buildGeneralWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="no-print fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] flex items-center justify-center animate-wa-pulse transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#222222]"
    >
      <WhatsAppIcon className="w-7 h-7" />
    </a>
  );
};
