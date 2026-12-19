import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  settings: Record<string, string>;
}

export const CheckoutModal: React.FC<Props> = ({ settings }) => {
  const { items, isCheckoutOpen, setIsCheckoutOpen, subtotal, clearCart, savePastOrder } = useCart();
  const { lang, t } = useLanguage();

  const dineInOk = settings.dine_in_enabled !== 'false';
  const takeawayOk = settings.takeaway_enabled !== 'false';
  const deliveryOk = settings.delivery_enabled !== 'false';
  const whatsappNumber = settings.whatsapp_number || '919845940640';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'delivery'>('dine_in');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [consentSave, setConsentSave] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<{
    order_code: string;
    whatsappUrl: string;
  } | null>(null);

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setSubmittedOrder(null);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError(lang === 'kn' ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.' : 'Please enter your full name.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      setError(
        lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.'
          : 'Please enter a valid 10-digit phone number.'
      );
      return;
    }
    if (orderType === 'delivery' && address.trim().length < 5) {
      setError(
        lang === 'kn' ? 'ದಯವಿಟ್ಟು ಡೆಲಿವರಿ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.' : 'Please enter your delivery address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name.trim(),
          customer_phone: phone.trim(),
          order_type: orderType,
          delivery_address: orderType === 'delivery' ? address.trim() : '',
          notes: notes.trim(),
          items: items.map((i) => ({
            id: i.id,
            size_label: i.size_label_en,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not place order');
      }

      const orderTypeLabel =
        orderType === 'dine_in' ? 'Dine-In' : orderType === 'takeaway' ? 'Takeaway' : 'Delivery';

      const lines = [
        `*Cafe Culture – Bites n Brews (Order Request)*`,
        `Order Ref: ${data.order_code}`,
        `Customer: ${name.trim()}`,
        `Phone: ${phone.trim()}`,
        `Order Type: ${orderTypeLabel}`,
        ...(orderType === 'delivery' ? [`Address: ${address.trim()}`] : []),
        ``,
        `*Selected Dishes:*`,
        ...items.map(
          (i, idx) =>
            `${idx + 1}. ${i.name_en}${i.size_label_en ? ` (${i.size_label_en})` : ''} — ₹${
              i.unit_price
            } × ${i.quantity} = ₹${i.unit_price * i.quantity}`
        ),
        ``,
        `*Total Amount: ₹${data.total}*`,
        ...(notes.trim() ? [`Notes: ${notes.trim()}`] : []),
        ``,
        `_Please confirm this order from Cafe Culture._`,
      ];

      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;

      if (consentSave) {
        savePastOrder({
          order_code: data.order_code,
          created_at: new Date().toISOString(),
          total: data.total,
          items: [...items],
        });
      }

      setSubmittedOrder({ order_code: data.order_code, whatsappUrl });
      clearCart();
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isCheckoutOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-[#181411] text-[#FAF5EC] border border-[#FAF5EC]/15 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#FAF5EC]/10">
              <h2 className="font-display text-2xl font-bold">{t('checkoutTitle')}</h2>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 rounded-full hover:bg-[#FAF5EC]/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedOrder ? (
              <div className="py-6 space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-[#D4A853]/15 text-[#D4A853] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-xs uppercase tracking-widest text-[#FAF5EC]/60">
                    {t('orderRefLabel')}
                  </div>
                  <div className="font-display text-3xl font-bold text-[#D4A853] mt-1">
                    {submittedOrder.order_code}
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-950/40 border border-amber-500/30 p-4 text-xs text-amber-200 leading-relaxed text-left flex gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>{t('orderPendingNotice')}</span>
                </div>
                <a
                  href={submittedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{t('submitWhatsApp')}</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="pt-5 space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#FAF5EC]/75 mb-1.5">
                    {t('customerName')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#FAF5EC]/75 mb-1.5">
                    {t('customerPhone')} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98459 40640"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#FAF5EC]/75 mb-1.5">
                    {t('orderType')} *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'dine_in', label: t('dineIn'), ok: dineInOk },
                        { id: 'takeaway', label: t('takeaway'), ok: takeawayOk },
                        { id: 'delivery', label: t('delivery'), ok: deliveryOk },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.ok}
                        onClick={() => setOrderType(opt.id)}
                        className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          orderType === opt.id
                            ? 'bg-[#E06D2B] text-white border-[#E06D2B]'
                            : 'bg-[#241E1A] text-[#FAF5EC]/80 border-[#FAF5EC]/15'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {orderType === 'delivery' && (
                  <div>
                    <label className="block text-xs font-medium text-[#FAF5EC]/75 mb-1.5">
                      {t('deliveryAddress')} *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#FAF5EC]/75 mb-1.5">
                    {t('orderNotes')}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm focus:outline-none focus:border-[#E06D2B]"
                  />
                </div>

                {/* Review Order Summary */}
                <div className="rounded-2xl bg-[#241E1A] border border-[#FAF5EC]/10 p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#D4A853]">
                    {t('reviewOrder')}
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 text-xs text-[#FAF5EC]/80">
                    {items.map((i) => (
                      <div key={i.key} className="flex justify-between">
                        <span>
                          {i.quantity}× {lang === 'kn' ? i.name_kn : i.name_en}
                          {i.size_label_en ? ` (${i.size_label_en})` : ''}
                        </span>
                        <span>₹{i.unit_price * i.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#FAF5EC]/10 flex justify-between text-sm font-bold">
                    <span>{t('total')}</span>
                    <span className="text-[#D4A853]">₹{subtotal}</span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#FAF5EC]/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentSave}
                    onChange={(e) => setConsentSave(e.target.checked)}
                    className="mt-0.5 accent-[#E06D2B]"
                  />
                  <span>{t('consentOrderAgain')}</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{submitting ? '...' : t('submitWhatsApp')}</span>
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
