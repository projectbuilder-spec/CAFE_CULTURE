import React, { useEffect, useState } from 'react';
import { Hero } from '../components/Hero';
import { BestsellersAndPromos } from '../components/BestsellersAndPromos';
import { MenuSection } from '../components/MenuSection';
import { CartDrawer } from '../components/CartDrawer';
import { CheckoutModal } from '../components/CheckoutModal';
import { ReservationAndEvents } from '../components/ReservationAndEvents';
import { GalleryReviewsLocation } from '../components/GalleryReviewsLocation';
import { Footer } from '../components/Footer';
import { FloatingWhatsApp } from '../components/FloatingWhatsApp';
import { useCart } from '../context/CartContext';
import type { Category, ComboOffer, MenuItem, PromoBanner, ReviewItem } from '../types';

export const HomePage: React.FC = () => {
  const { setIsCartOpen } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [combos, setCombos] = useState<ComboOffer[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/menu').then((r) => r.json()),
      fetch('/api/promotions').then((r) => r.json()),
      fetch('/api/reviews').then((r) => r.json()),
      fetch('/api/settings').then((r) => r.json()),
    ])
      .then(([menuData, promoData, revData, setData]) => {
        if (!active) return;
        setCategories(menuData.categories || []);
        setItems(menuData.items || []);
        setCombos(promoData.combos || []);
        setBanners(promoData.banners || []);
        setReviews(revData.reviews || []);
        setSettings(setData || {});
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleOrderNow = () => {
    if (items.length > 0) {
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
      setIsCartOpen(true);
    }
  };

  return (
    <main>
      <Hero onOpenOrder={handleOrderNow} />

      {loading ? (
        <div className="py-20 bg-[#161311] text-center text-sm text-[#FAF5EC]/60">
          Loading Cafe Culture Menu...
        </div>
      ) : (
        <>
          <BestsellersAndPromos
            items={items}
            combos={combos}
            banners={banners}
            onSelectItem={setSelectedItem}
          />
          <MenuSection
            categories={categories}
            items={items}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
          />
        </>
      )}

      <ReservationAndEvents whatsappNumber={settings.whatsapp_number} />
      <GalleryReviewsLocation reviews={reviews} settings={settings} />
      <Footer />

      <CartDrawer categories={categories} allItems={items} />
      <CheckoutModal settings={settings} />
      <FloatingWhatsApp whatsappNumber={settings.whatsapp_number} />
    </main>
  );
};
