import React from 'react';

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.08c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.38-5.16-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.24.61.84 2.1.91 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.32.39-.45.52-.15.15-.31.31-.13.61.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.69-.15.28.1 1.79.84 2.1.99.31.15.51.23.59.36.08.13.08.76-.16 1.44z" />
  </svg>
);

export const ShopLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="10" fill="#8B5E3C" />
    <rect x="2.5" y="2.5" width="35" height="35" rx="8" stroke="#FAF7F2" strokeOpacity="0.25" strokeWidth="1" />
    <path
      d="M8.5 21.5C8.5 19.567 10.067 18 12 18H28C29.933 18 31.5 19.567 31.5 21.5V26.5H8.5V21.5Z"
      fill="#FAF7F2"
    />
    <path
      d="M11.5 18V14C11.5 12.3431 12.8431 11 14.5 11H25.5C27.1569 11 28.5 12.3431 28.5 14V18"
      stroke="#FAF7F2"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path d="M14.5 21.5H25.5" stroke="#8B5E3C" strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M11.5 26.5V30M28.5 26.5V30"
      stroke="#FAF7F2"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);
