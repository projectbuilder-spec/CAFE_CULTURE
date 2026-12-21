import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, MessageCircle, Navigation, Phone, Star } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ReviewItem } from '../types';

interface Props {
  reviews: ReviewItem[];
  settings: Record<string, string>;
}

const GALLERY_IMAGES = [
  { src: '/images/cafe-ambience.jpg', alt: 'Cafe Culture Shivamogga cozy contemporary interior' },
  { src: '/images/hero-feast.jpg', alt: 'Artisan pizza and latte art cappuccino' },
  { src: '/images/food-pasta.jpg', alt: 'Creamy Alfredo and spicy Arrabbiata pasta' },
  { src: '/images/food-wraps.jpg', alt: 'Grilled paneer tikka wrap at Cafe Culture' },
  { src: '/images/food-drinks.jpg', alt: 'Blue Lagoon mocktail, Nutella shake and iced frappe' },
  { src: '/images/food-desserts.jpg', alt: 'Hot sizzling chocolate brownie with vanilla ice cream' },
];

export const GalleryReviewsLocation: React.FC<Props> = ({ reviews, settings }) => {
  const { lang, t } = useLanguage();
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const whatsappNumber = settings.whatsapp_number || '919845940640';
  const openingHours =
    lang === 'kn'
      ? settings.opening_hours_kn || 'ಬುಧವಾರ – ಸೋಮವಾರ: ಬೆಳಿಗ್ಗೆ 11:00 – ರಾತ್ರಿ 9:00 (ಮಂಗಳವಾರ ರಜೆ)'
      : settings.opening_hours_en || 'Wed – Mon: 11:00 AM – 9:00 PM';

  const mapsQuery = encodeURIComponent(
    'Cafe Culture Bites n Brews, 60 Feet APMC Road, Behind Shivalaya, Vinoba Nagara, Shivamogga, Karnataka 577204'
  );

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const resp = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer_name: name, rating, comment }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not submit review');
      setSubmitted(true);
      setName('');
      setComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Gallery */}
      <section id="gallery" className="py-20 bg-[#FAF5EC] text-[#1A1614]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-5xl font-bold">{t('galleryTitle')}</h2>
            <p className="text-sm sm:text-base text-[#5C3A21]/75 mt-2">{t('gallerySubtitle')}</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
            {GALLERY_IMAGES.map((img, i) => (
              <motion.div
                key={img.src}
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className={`group relative rounded-3xl overflow-hidden shadow-md bg-[#E8DEC8] ${
                  i === 0 ? 'col-span-2 md:col-span-1 h-56 sm:h-72' : 'h-48 sm:h-72'
                }`}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Genuine Guest Reviews */}
      <section className="py-20 bg-[#181411] text-[#FAF5EC] border-t border-[#FAF5EC]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold">{t('reviewsTitle')}</h2>
              <p className="text-sm text-[#FAF5EC]/70 mt-1.5">{t('reviewsSubtitle')}</p>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-2xl bg-[#221C18] border border-[#FAF5EC]/10 p-8 text-center text-sm text-[#FAF5EC]/70">
                {t('noReviewsYet')}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-[#221C18] border border-[#FAF5EC]/10 p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{rev.customer_name}</span>
                      <div className="flex items-center gap-0.5 text-[#D4A853]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#FAF5EC]/80 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#221C18] border border-[#FAF5EC]/10 p-6 sm:p-7">
            <h3 className="font-display text-xl font-bold mb-4">{t('leaveReview')}</h3>
            {submitted ? (
              <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-sm text-emerald-200">
                {t('reviewSuccess')}
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                    {error}
                  </div>
                )}
                <div>
                  <label className="block text-xs text-[#FAF5EC]/75 mb-1">{t('customerName')} *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#14110F] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#FAF5EC]/75 mb-1">{t('yourRating')}</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= rating ? 'text-[#D4A853] fill-current' : 'text-[#FAF5EC]/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#FAF5EC]/75 mb-1">{t('yourComment')} *</label>
                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#14110F] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#E06D2B] hover:bg-[#c85b1e] text-white text-sm font-semibold cursor-pointer"
                >
                  {submitting ? '...' : t('submitReview')}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Location & Contact */}
      <section id="contact" className="py-20 bg-[#12100E] text-[#FAF5EC] border-t border-[#FAF5EC]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#E06D2B]">
                {t('brandName')} – {t('tagline')}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">{t('locationTitle')}</h2>
            </div>

            <div className="space-y-4 text-sm text-[#FAF5EC]/80">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#E06D2B] shrink-0 mt-0.5" />
                <span>
                  60 Feet APMC Road, Behind Shivalaya,
                  <br />
                  Vinoba Nagara, Shivamogga, Karnataka – 577204
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#E06D2B] shrink-0" />
                <a href="tel:+919845940640" className="hover:text-[#D4A853] font-semibold">
                  +91 98459 40640
                </a>
              </div>
              <div className="rounded-2xl bg-gradient-to-r from-[#241B16] to-[#1A1411] border border-[#D4A853]/40 p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#D4A853] shrink-0" />
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#D4A853] font-bold">
                      {t('openingHours')}
                    </div>
                    <div className="text-sm font-semibold text-[#FAF5EC]">{openingHours}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/60 text-red-300 text-xs font-bold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  Tuesday Closed
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="tel:+919845940640"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#E06D2B] hover:bg-[#c85b1e] text-white text-sm font-semibold transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>{t('callUs')}</span>
              </a>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('chatWhatsApp')}</span>
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FAF5EC]/10 hover:bg-[#FAF5EC]/20 border border-[#FAF5EC]/20 text-sm font-semibold transition-colors"
              >
                <Navigation className="w-4 h-4 text-[#D4A853]" />
                <span>{t('getDirections')}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 h-80 sm:h-96 rounded-3xl overflow-hidden border border-[#FAF5EC]/15 shadow-2xl">
            <iframe
              title="Cafe Culture Shivamogga Location Map"
              src={`https://maps.google.com/maps?q=${mapsQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full border-0 grayscale-[20%] contrast-[1.05]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </>
  );
};
