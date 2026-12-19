import React from 'react';
import { Coffee, Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const mapsQuery = encodeURIComponent(
    'Cafe Culture Bites n Brews, Vinoba Nagara, Shivamogga, Karnataka 577204'
  );

  return (
    <footer className="bg-[#0B0A09] text-[#FAF5EC]/80 border-t border-[#FAF5EC]/10 pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#FAF5EC]/10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#E06D2B] flex items-center justify-center text-white">
              <Coffee className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display text-lg font-bold text-[#FAF5EC]">{t('brandName')}</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#D4A853]">{t('tagline')}</div>
            </div>
          </div>
          <p className="text-xs text-[#FAF5EC]/60 leading-relaxed">{t('aboutText')}</p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#D4A853] mb-4">
            {t('footerExplore')}
          </h4>
          <ul className="space-y-2 text-sm">
            <li><a href="#home" className="hover:text-[#E06D2B] transition-colors">{t('navHome')}</a></li>
            <li><a href="#menu" className="hover:text-[#E06D2B] transition-colors">{t('navMenu')}</a></li>
            <li><a href="#gallery" className="hover:text-[#E06D2B] transition-colors">{t('navGallery')}</a></li>
            <li><a href="#reserve" className="hover:text-[#E06D2B] transition-colors">{t('navReserve')}</a></li>
            <li><a href="#contact" className="hover:text-[#E06D2B] transition-colors">{t('navContact')}</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#D4A853] mb-4">
            {t('footerContact')}
          </h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#E06D2B]" />
              <a href="tel:+919845940640" className="hover:text-white">+91 98459 40640</a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <a
                href="https://wa.me/919845940640"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                {t('chatWhatsApp')}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Instagram className="w-4 h-4 text-[#E06D2B]" />
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                @cafeculture.shivamogga
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#D4A853] mb-4">
            {t('footerAddressTitle')}
          </h4>
          <p className="text-xs text-[#FAF5EC]/70 leading-relaxed mb-3">
            60 Feet APMC Road, Behind Shivalaya, Vinoba Nagara, Shivamogga, Karnataka – 577204.
          </p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4A853] hover:text-[#E06D2B]"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{t('getDirections')}</span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 text-center text-xs text-[#FAF5EC]/45">
        {t('footerCopyright')}
      </div>
    </footer>
  );
};
