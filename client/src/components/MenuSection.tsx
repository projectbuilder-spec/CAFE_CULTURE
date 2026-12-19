import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Search, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import type { Category, MenuItem, SizeOption } from '../types';

interface Props {
  categories: Category[];
  items: MenuItem[];
  selectedItem: MenuItem | null;
  onSelectItem: (item: MenuItem | null) => void;
}

export const MenuSection: React.FC<Props> = ({
  categories,
  items,
  selectedItem,
  onSelectItem,
}) => {
  const { lang, t } = useLanguage();
  const { items: cartItems, addItem, updateQuantity } = useCart();
  const [activeCat, setActiveCat] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<Record<number, SizeOption>>({});

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCat !== 'all' && item.category_id !== activeCat) return false;
      if (!q) return true;
      return (
        item.name_en.toLowerCase().includes(q) ||
        item.name_kn.toLowerCase().includes(q) ||
        item.description_en.toLowerCase().includes(q)
      );
    });
  }, [items, activeCat, search]);

  const getChosenSize = (item: MenuItem): SizeOption | undefined => {
    if (!item.sizes || item.sizes.length === 0) return undefined;
    return selectedSizes[item.id] ?? item.sizes[0];
  };

  const getCartQty = (item: MenuItem, size?: SizeOption): number => {
    const key = `${item.id}-${size?.label_en || 'std'}`;
    return cartItems.find((c) => c.key === key)?.quantity ?? 0;
  };

  // Smart recommendations: beverages alongside food, desserts alongside main courses
  const smartRecommendations = useMemo(() => {
    if (!selectedItem) return [];
    const selectedCat = categories.find((c) => c.id === selectedItem.category_id);
    const isFood = ['pasta', 'wraps', 'noodles', 'pizza'].includes(selectedCat?.slug || '');
    const targetSlugs = isFood
      ? ['mocktails', 'coffee-beverages', 'frappe', 'desserts']
      : ['pizza', 'wraps', 'desserts'];
    const targetCatIds = new Set(categories.filter((c) => targetSlugs.includes(c.slug)).map((c) => c.id));
    return items.filter((i) => targetCatIds.has(i.category_id) && i.id !== selectedItem.id).slice(0, 3);
  }, [selectedItem, categories, items]);

  return (
    <section id="menu" className="py-20 sm:py-24 bg-[#FAF5EC] text-[#1A1614]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#E06D2B]">
              {t('pureVegBadge')}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#1A1614] mt-2">
              {t('menuTitle')}
            </h2>
            <p className="text-[#5C3A21]/80 text-sm sm:text-base mt-2 max-w-xl">
              {t('menuSubtitle')}
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#5C3A21]/60 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#5C3A21]/20 text-sm text-[#1A1614] placeholder:text-[#5C3A21]/50 focus:outline-none focus:border-[#E06D2B] shadow-sm"
            />
          </div>
        </div>

        {/* Category Navigation Tabs */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-4 mb-8 border-b border-[#5C3A21]/15">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              activeCat === 'all'
                ? 'bg-[#1A1614] text-[#FAF5EC] shadow-md'
                : 'bg-white text-[#5C3A21] border border-[#5C3A21]/15 hover:border-[#E06D2B]'
            }`}
          >
            {t('allCategories')} ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                activeCat === cat.id
                  ? 'bg-[#E06D2B] text-white shadow-md shadow-[#E06D2B]/25'
                  : 'bg-white text-[#5C3A21] border border-[#5C3A21]/15 hover:border-[#E06D2B]'
              }`}
            >
              {lang === 'kn' ? cat.name_kn : cat.name_en}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const chosenSize = getChosenSize(item);
            const displayPrice = chosenSize
              ? chosenSize.price
              : item.price_min;
            const qty = getCartQty(item, chosenSize);
            const cartKey = `${item.id}-${chosenSize?.label_en || 'std'}`;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="group bg-white rounded-3xl border border-[#5C3A21]/10 hover:border-[#E06D2B]/40 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => onSelectItem(item)}
                  className="relative h-44 overflow-hidden cursor-pointer bg-[#F3EAD8]"
                >
                  <img
                    src={item.image_url}
                    alt={lang === 'kn' ? item.name_kn : item.name_en}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Veg Indicator */}
                  <div
                    title={t('vegLabel')}
                    className="absolute top-3 left-3 w-5 h-5 rounded bg-white/95 border-2 border-emerald-600 flex items-center justify-center shadow"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  </div>
                  {/* Badges */}
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    {item.is_bestseller && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E06D2B] text-white text-[10px] font-bold uppercase tracking-wider">
                        {t('bestsellerTag')}
                      </span>
                    )}
                    {item.is_special && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1A1614] text-[#D4A853] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        {t('specialTag')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        onClick={() => onSelectItem(item)}
                        className="font-display text-lg font-bold text-[#1A1614] group-hover:text-[#E06D2B] transition-colors cursor-pointer leading-snug"
                      >
                        {lang === 'kn' ? item.name_kn : item.name_en}
                      </h3>
                      <div className="text-right shrink-0">
                        <div className="text-base font-bold text-[#1A1614]">₹{displayPrice}</div>
                        {item.price_max && (
                          <div className="text-[11px] text-[#5C3A21]/60">
                            ₹{item.price_min}–{item.price_max}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#5C3A21]/75 mt-1.5 line-clamp-2">
                      {lang === 'kn' ? item.description_kn : item.description_en}
                    </p>

                    {/* Size Selector for range items */}
                    {item.sizes && item.sizes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {item.sizes.map((sz) => {
                          const isSelected = chosenSize?.label_en === sz.label_en;
                          return (
                            <button
                              key={sz.label_en}
                              type="button"
                              onClick={() =>
                                setSelectedSizes((prev) => ({ ...prev, [item.id]: sz }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#1A1614] text-[#FAF5EC] border-[#1A1614]'
                                  : 'bg-[#FAF5EC] text-[#5C3A21] border-[#5C3A21]/20 hover:border-[#E06D2B]'
                              }`}
                            >
                              {lang === 'kn' ? sz.label_kn : sz.label_en} · ₹{sz.price}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Add / Quantity Controls */}
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => addItem(item, chosenSize)}
                      className="w-full py-2.5 rounded-xl bg-[#FAF5EC] hover:bg-[#E06D2B] text-[#1A1614] hover:text-white border border-[#5C3A21]/20 hover:border-[#E06D2B] text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t('addToCart')}</span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between bg-[#1A1614] text-[#FAF5EC] rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(cartKey, qty - 1)}
                        className="w-9 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(cartKey, qty + 1)}
                        className="w-9 h-8 rounded-lg bg-[#E06D2B] hover:bg-[#c85b1e] flex items-center justify-center cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Product Detail Popup Modal with Smart Recommendations */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onSelectItem(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1A1614] text-[#FAF5EC] border border-[#FAF5EC]/15 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="relative h-56">
                <img
                  src={selectedItem.image_url}
                  alt={lang === 'kn' ? selectedItem.name_kn : selectedItem.name_en}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onSelectItem(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-[#E06D2B] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold">
                      {lang === 'kn' ? selectedItem.name_kn : selectedItem.name_en}
                    </h3>
                    <p className="text-sm text-[#FAF5EC]/75 mt-1.5">
                      {lang === 'kn' ? selectedItem.description_kn : selectedItem.description_en}
                    </p>
                  </div>
                  <span className="text-xl font-bold text-[#D4A853] shrink-0">
                    ₹{(getChosenSize(selectedItem)?.price ?? selectedItem.price_min)}
                  </span>
                </div>

                {selectedItem.sizes.length > 0 && (
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#FAF5EC]/60 mb-2">
                      {t('selectSize')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedItem.sizes.map((sz) => {
                        const active = getChosenSize(selectedItem)?.label_en === sz.label_en;
                        return (
                          <button
                            key={sz.label_en}
                            type="button"
                            onClick={() =>
                              setSelectedSizes((prev) => ({ ...prev, [selectedItem.id]: sz }))
                            }
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#E06D2B] text-white border-[#E06D2B]'
                                : 'bg-[#241E1A] text-[#FAF5EC]/80 border-[#FAF5EC]/15'
                            }`}
                          >
                            {lang === 'kn' ? sz.label_kn : sz.label_en} — ₹{sz.price}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    addItem(selectedItem, getChosenSize(selectedItem));
                    onSelectItem(null);
                  }}
                  className="w-full py-3.5 rounded-full bg-[#E06D2B] hover:bg-[#c85b1e] text-white font-semibold transition-colors cursor-pointer"
                >
                  {t('addToCart')} — ₹{getChosenSize(selectedItem)?.price ?? selectedItem.price_min}
                </button>

                {/* Smart Recommendations */}
                {smartRecommendations.length > 0 && (
                  <div className="pt-4 border-t border-[#FAF5EC]/10">
                    <div className="text-xs uppercase tracking-wider text-[#D4A853] font-semibold mb-3">
                      {t('smartRecTitle')}
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {smartRecommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-xl bg-[#241E1A] border border-[#FAF5EC]/10 p-2.5 flex flex-col justify-between gap-2"
                        >
                          <div className="text-xs font-medium line-clamp-2">
                            {lang === 'kn' ? rec.name_kn : rec.name_en}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-[#D4A853] font-bold">₹{rec.price_min}</span>
                            <button
                              type="button"
                              onClick={() => addItem(rec, rec.sizes[0])}
                              className="w-6 h-6 rounded-full bg-[#E06D2B] text-white flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
