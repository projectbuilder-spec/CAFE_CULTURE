import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Coffee, Menu, ShoppingBag, ShieldCheck, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';

export const Navbar: React.FC = () => {
  const { lang, setLang, t } = useLanguage();
  const { totalCount, setIsCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { href: '/#home', label: t('navHome') },
    { href: '/#menu', label: t('navMenu') },
    { href: '/#reserve', label: t('navReserve') },
    { href: '/#gallery', label: t('navGallery') },
    { href: '/#events', label: t('navEvents') },
    { href: '/#contact', label: t('navContact') },
  ];

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') return;
    const id = href.split('#')[1];
    if (id) {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || isAdmin
          ? 'bg-[#12100E]/90 backdrop-blur-xl border-b border-[#FAF5EC]/10 shadow-2xl'
          : 'bg-gradient-to-b from-[#12100E]/85 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E06D2B] to-[#8B5A2B] flex items-center justify-center shadow-lg shadow-[#E06D2B]/20 group-hover:scale-105 transition-transform">
            <Coffee className="w-5 h-5 text-[#FAF5EC]" />
          </div>
          <div>
            <div className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#FAF5EC] leading-none">
              {t('brandName')}
            </div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#D4A853] mt-1 font-medium">
              {t('tagline')}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        {!isAdmin && (
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  if (location.pathname === '/') {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }
                }}
                className="text-sm font-medium text-[#FAF5EC]/80 hover:text-[#E06D2B] transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-[#E06D2B] hover:after:w-full after:transition-all"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Functional Language Switcher: [ ಕನ್ನಡ | English ] */}
          <div
            role="group"
            aria-label="Language Switcher"
            className="flex items-center bg-[#1F1A17] border border-[#FAF5EC]/15 rounded-full p-1 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => setLang('kn')}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition-all font-kannada cursor-pointer ${
                lang === 'kn'
                  ? 'bg-[#E06D2B] text-white shadow-sm'
                  : 'text-[#FAF5EC]/75 hover:text-[#FAF5EC]'
              }`}
            >
              ಕನ್ನಡ
            </button>
            <span className="text-[#FAF5EC]/25 px-0.5">|</span>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition-all cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#E06D2B] text-white shadow-sm'
                  : 'text-[#FAF5EC]/75 hover:text-[#FAF5EC]'
              }`}
            >
              English
            </button>
          </div>

          {!isAdmin && (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={t('cartTitle')}
              className="relative flex items-center gap-2 bg-[#FAF5EC]/10 hover:bg-[#E06D2B] border border-[#FAF5EC]/15 hover:border-[#E06D2B] text-[#FAF5EC] px-3.5 py-2 rounded-full transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline text-sm font-semibold">{t('cartTitle')}</span>
              {totalCount > 0 && (
                <motion.span
                  key={totalCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="bg-[#D4A853] text-[#12100E] text-xs font-bold min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center"
                >
                  {totalCount}
                </motion.span>
              )}
            </button>
          )}

          <Link
            to={isAdmin ? '/' : '/admin'}
            title={isAdmin ? t('backToSite') : t('navAdmin')}
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-[#FAF5EC]/70 hover:text-[#D4A853] border border-[#FAF5EC]/15 px-3 py-2 rounded-full transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isAdmin ? t('backToSite') : t('navAdmin')}</span>
          </Link>

          {/* Mobile Menu Toggle */}
          {!isAdmin && (
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden p-2 rounded-full bg-[#FAF5EC]/10 text-[#FAF5EC] hover:bg-[#FAF5EC]/20 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen && !isAdmin && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-[#181411]/98 backdrop-blur-xl border-b border-[#FAF5EC]/10 overflow-hidden"
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (location.pathname === '/') {
                      e.preventDefault();
                      handleNavClick(link.href);
                    }
                  }}
                  className="px-3 py-2.5 rounded-xl text-base font-medium text-[#FAF5EC]/90 hover:bg-[#FAF5EC]/10 hover:text-[#E06D2B] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#D4A853] hover:bg-[#FAF5EC]/10 flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {t('navAdmin')}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
