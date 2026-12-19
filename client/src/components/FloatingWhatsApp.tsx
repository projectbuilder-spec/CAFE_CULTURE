import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const FloatingWhatsApp: React.FC<{ whatsappNumber?: string }> = ({
  whatsappNumber = '919845940640',
}) => {
  const { lang } = useLanguage();
  const text = encodeURIComponent(
    lang === 'kn'
      ? 'ನಮಸ್ಕಾರ ಕೆಫೆ ಕಲ್ಚರ್! ನನಗೆ ಮೆನು ಮತ್ತು ಟೇಬಲ್ ಬಗ್ಗೆ ಮಾಹಿತಿ ಬೇಕಾಗಿದೆ.'
      : 'Hello Cafe Culture! I would like to enquire about your menu / table availability.'
  );

  return (
    <a
      href={`https://wa.me/${whatsappNumber}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-3.5 rounded-full shadow-2xl shadow-black/40 transition-all hover:scale-105"
    >
      <span className="relative flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
        <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
      </span>
      <MessageCircle className="w-5 h-5 fill-current" />
      <span className="hidden sm:inline text-sm font-semibold">WhatsApp</span>
    </a>
  );
};
