import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CalendarCheck, Clock, Leaf, ShoppingBag, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const HERO_BACKDROPS = ['/images/hero-feast.jpg', '/images/cafe-ambience.jpg'];

interface HeroProps {
  onOpenOrder: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenOrder }) => {
  const { lang, t } = useLanguage();
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((i) => (i + 1) % HERO_BACKDROPS.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden bg-[#12100E]"
    >
      {/* Animated Background Transitions */}
      <AnimatePresence mode="sync">
        <motion.div
          key={HERO_BACKDROPS[bgIndex]}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 0.48, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${HERO_BACKDROPS[bgIndex]})` }}
        />
      </AnimatePresence>

      {/* Rich Atmospheric Overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#12100E] via-[#12100E]/82 to-[#12100E]/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#12100E] via-transparent to-[#12100E]/60" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid lg:grid-cols-12 gap-10 items-center">
        {/* Left Editorial Copy */}
        <div className="lg:col-span-7 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex flex-wrap items-center gap-3"
          >
            <span className="px-3.5 py-1.5 rounded-full bg-[#E06D2B]/15 border border-[#E06D2B]/40 text-[#F28C38] text-xs font-semibold tracking-[0.2em] uppercase">
              {t('heroEyebrow')}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <Leaf className="w-3.5 h-3.5" />
              {t('pureVegBadge')}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-[64px] font-bold text-[#FAF5EC] leading-[1.12] tracking-tight"
          >
            {t('heroHeadline')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-base sm:text-lg text-[#FAF5EC]/80 max-w-xl leading-relaxed"
          >
            {t('heroSubheadline')}
          </motion.p>

          {/* High-Visibility Timings & Tuesday Closed Sign */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="inline-flex flex-wrap items-center gap-3 rounded-2xl bg-[#1F1814]/90 backdrop-blur-md border border-[#D4A853]/45 px-4 py-3 shadow-xl shadow-black/40"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FAF5EC]">
              <Clock className="w-4 h-4 text-[#D4A853] shrink-0" />
              <span>Wed – Mon: 11:00 AM – 9:00 PM</span>
            </div>
            <span className="hidden sm:inline text-[#FAF5EC]/25">•</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/60 text-red-300 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              Tuesday Closed
            </span>
          </motion.div>

          {/* 3 Primary CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <button
              type="button"
              onClick={() => scrollTo('menu')}
              className="group inline-flex items-center gap-2.5 bg-[#E06D2B] hover:bg-[#c85b1e] text-white font-semibold px-6 py-3.5 rounded-full shadow-xl shadow-[#E06D2B]/25 transition-all cursor-pointer"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>{t('btnExploreMenu')}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={onOpenOrder}
              className="inline-flex items-center gap-2.5 bg-[#FAF5EC] hover:bg-[#F3EAD8] text-[#12100E] font-semibold px-6 py-3.5 rounded-full shadow-lg transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#E06D2B]" />
              <span>{t('btnOrderNow')}</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo('reserve')}
              className="inline-flex items-center gap-2.5 bg-[#FAF5EC]/10 hover:bg-[#FAF5EC]/20 backdrop-blur-md border border-[#FAF5EC]/25 text-[#FAF5EC] font-medium px-6 py-3.5 rounded-full transition-all cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-[#D4A853]" />
              <span>{t('btnReserveTable')}</span>
            </button>
          </motion.div>
        </div>

        {/* Right Floating Food Cards */}
        <div className="lg:col-span-5 hidden md:block relative">
          <div className="relative h-[460px]">
            {/* Main Visual Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="absolute right-0 top-4 w-[82%] rounded-3xl overflow-hidden border border-[#FAF5EC]/15 bg-[#1C1714]/80 backdrop-blur-xl shadow-2xl"
            >
              <img
                src="/images/hero-feast.jpg"
                alt="Artisan Pizza and Cappuccino at Cafe Culture Shivamogga"
                className="w-full h-64 object-cover"
              />
              <div className="p-5 flex items-center justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#D4A853] font-semibold">
                    <Sparkles className="w-3 h-3" /> {t('specialTag')}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#FAF5EC] mt-0.5">
                    {lang === 'kn' ? 'ಆಲ್-ಇನ್-ಒನ್ ಪಿಜ್ಜಾ' : 'All-in-One Pizza'}
                  </h3>
                </div>
                <span className="text-lg font-bold text-[#F28C38]">₹499</span>
              </div>
            </motion.div>

            {/* Secondary Floating Card - Sizzling Brownie */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0, y: [0, -8, 0] }}
              transition={{
                opacity: { duration: 0.8, delay: 0.45 },
                y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="absolute left-0 bottom-4 w-64 rounded-2xl overflow-hidden border border-[#FAF5EC]/20 bg-[#1F1915]/90 backdrop-blur-xl shadow-2xl p-3 flex items-center gap-3.5"
            >
              <img
                src="/images/food-desserts.jpg"
                alt="Hot Sizzling Brownie at Cafe Culture"
                className="w-16 h-16 rounded-xl object-cover shrink-0"
              />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#E06D2B] font-bold">
                  {t('bestsellerTag')}
                </div>
                <div className="text-sm font-semibold text-[#FAF5EC] leading-snug">
                  {lang === 'kn' ? 'ಹಾಟ್ ಸಿಜ್ಲಿಂಗ್ ಬ್ರೌನಿ' : 'Hot Sizzling Brownie'}
                </div>
                <div className="text-xs text-[#D4A853] font-bold mt-0.5">₹198</div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Cue */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-1.5 text-[#FAF5EC]/40 text-xs tracking-widest uppercase">
        <div className="w-5 h-8 rounded-full border border-[#FAF5EC]/25 flex justify-center pt-1.5">
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="w-1 h-1.5 rounded-full bg-[#E06D2B]"
          />
        </div>
      </div>
    </section>
  );
};
