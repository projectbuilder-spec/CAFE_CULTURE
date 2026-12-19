import React from 'react';
import { motion } from 'framer-motion';
import { Flame, History, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import type { ComboOffer, MenuItem, PromoBanner } from '../types';

interface Props {
  items: MenuItem[];
  combos: ComboOffer[];
  banners: PromoBanner[];
  onSelectItem: (item: MenuItem) => void;
}

export const BestsellersAndPromos: React.FC<Props> = ({ items, combos, banners, onSelectItem }) => {
  const { lang, t } = useLanguage();
  const { addItem, pastOrders, loadPastOrder, clearPastOrders } = useCart();

  const bestsellers = items.filter((i) => i.is_bestseller || i.is_special).slice(0, 6);

  return (
    <section className="py-16 sm:py-20 bg-[#161311] bg-grain border-t border-[#FAF5EC]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Admin-controlled Promotional Banners */}
        {banners.length > 0 && (
          <div className="grid gap-4">
            {banners.map((b) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="rounded-2xl bg-gradient-to-r from-[#2B1F17] via-[#1F1814] to-[#2B1F17] border border-[#D4A853]/30 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl"
              >
                <div>
                  {(lang === 'kn' ? b.badge_kn : b.badge_en) && (
                    <span className="inline-block px-3 py-1 rounded-full bg-[#E06D2B]/20 text-[#F28C38] text-xs font-semibold uppercase tracking-wider mb-2">
                      {lang === 'kn' ? b.badge_kn : b.badge_en}
                    </span>
                  )}
                  <h3 className="font-display text-2xl font-bold text-[#FAF5EC]">
                    {lang === 'kn' ? b.title_kn : b.title_en}
                  </h3>
                  {(lang === 'kn' ? b.subtitle_kn : b.subtitle_en) && (
                    <p className="text-sm text-[#FAF5EC]/75 mt-1">
                      {lang === 'kn' ? b.subtitle_kn : b.subtitle_en}
                    </p>
                  )}
                </div>
                <a
                  href={b.cta_link || '#menu'}
                  className="shrink-0 px-5 py-2.5 rounded-full bg-[#E06D2B] hover:bg-[#c85b1e] text-white text-sm font-semibold transition-colors"
                >
                  {lang === 'kn' ? b.cta_text_kn : b.cta_text_en}
                </a>
              </motion.div>
            ))}
          </div>
        )}

        {/* Order Again (Customer-consented local history) */}
        {pastOrders.length > 0 && (
          <div className="rounded-3xl bg-[#1E1915] border border-[#FAF5EC]/10 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#E06D2B]/15 text-[#E06D2B] flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#FAF5EC]">{t('orderAgainTitle')}</h3>
                  <p className="text-xs text-[#FAF5EC]/60">{t('orderAgainSubtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearPastOrders}
                className="inline-flex items-center gap-1.5 text-xs text-[#FAF5EC]/50 hover:text-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clearHistoryBtn')}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastOrders.map((po) => (
                <div
                  key={po.order_code}
                  className="rounded-2xl bg-[#14110F] border border-[#FAF5EC]/10 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#D4A853] font-semibold">
                      <span>{po.order_code}</span>
                      <span>₹{po.total}</span>
                    </div>
                    <p className="text-xs text-[#FAF5EC]/70 mt-2 line-clamp-2">
                      {po.items
                        .map((i) => `${i.quantity}× ${lang === 'kn' ? i.name_kn : i.name_en}`)
                        .join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadPastOrder(po)}
                    className="w-full py-2 rounded-xl bg-[#FAF5EC]/10 hover:bg-[#E06D2B] text-xs font-semibold text-[#FAF5EC] transition-colors cursor-pointer"
                  >
                    {t('repeatOrderBtn')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bestsellers & Cafe Signatures */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#E06D2B] mb-2">
                <Flame className="w-4 h-4" />
                <span>{t('bestsellerTag')}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF5EC]">
                {t('bestsellersTitle')}
              </h2>
              <p className="text-[#FAF5EC]/70 text-sm sm:text-base mt-2">{t('bestsellersSubtitle')}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bestsellers.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="group rounded-3xl bg-[#1E1915] border border-[#FAF5EC]/10 hover:border-[#E06D2B]/50 overflow-hidden transition-all duration-300 flex flex-col shadow-xl"
              >
                <div
                  onClick={() => onSelectItem(item)}
                  className="relative h-52 overflow-hidden cursor-pointer"
                >
                  <img
                    src={item.image_url}
                    alt={lang === 'kn' ? item.name_kn : item.name_en}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1915] via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    {item.is_bestseller && (
                      <span className="px-2.5 py-1 rounded-full bg-[#E06D2B] text-white text-[11px] font-semibold">
                        {t('bestsellerTag')}
                      </span>
                    )}
                    {item.is_special && (
                      <span className="px-2.5 py-1 rounded-full bg-[#D4A853] text-[#12100E] text-[11px] font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> {t('specialTag')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3
                        onClick={() => onSelectItem(item)}
                        className="font-display text-xl font-semibold text-[#FAF5EC] group-hover:text-[#F28C38] transition-colors cursor-pointer"
                      >
                        {lang === 'kn' ? item.name_kn : item.name_en}
                      </h3>
                      <span className="text-base font-bold text-[#D4A853] shrink-0">
                        {item.price_max ? `₹${item.price_min}–${item.price_max}` : `₹${item.price_min}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#FAF5EC]/65 mt-2 line-clamp-2">
                      {lang === 'kn' ? item.description_kn : item.description_en}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (item.sizes && item.sizes.length > 0) {
                        onSelectItem(item);
                      } else {
                        addItem(item);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#FAF5EC]/10 hover:bg-[#E06D2B] text-[#FAF5EC] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{item.sizes.length > 0 ? t('selectSize') : t('addToCart')}</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Admin-controlled Combo Offers (shown when configured by admin) */}
        {combos.length > 0 && (
          <div>
            <div className="mb-8">
              <h2 className="font-display text-3xl font-bold text-[#FAF5EC]">{t('combosTitle')}</h2>
              <p className="text-[#FAF5EC]/70 text-sm mt-1">{t('combosSubtitle')}</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {combos.map((c) => (
                <div
                  key={c.id}
                  className="rounded-3xl bg-gradient-to-br from-[#261E18] to-[#1A1512] border border-[#D4A853]/30 p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-bold text-[#FAF5EC]">
                        {lang === 'kn' ? c.title_kn : c.title_en}
                      </h3>
                      <span className="text-lg font-bold text-[#E06D2B]">₹{c.price}</span>
                    </div>
                    <p className="text-xs text-[#D4A853] mt-2 font-medium">
                      {lang === 'kn' ? c.items_text_kn : c.items_text_en}
                    </p>
                    <p className="text-xs text-[#FAF5EC]/70 mt-2">
                      {lang === 'kn' ? c.description_kn : c.description_en}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
