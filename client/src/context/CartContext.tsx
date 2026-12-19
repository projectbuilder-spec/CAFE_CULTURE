import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CartItem, MenuItem, PastOrderRecord, SizeOption } from '../types';

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  addItem: (item: MenuItem, size?: SizeOption) => void;
  updateQuantity: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  loadPastOrder: (order: PastOrderRecord) => void;
  pastOrders: PastOrderRecord[];
  savePastOrder: (record: PastOrderRecord) => void;
  clearPastOrders: () => void;
  totalCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_KEY = 'cafe_culture_cart_v1';
const HISTORY_KEY = 'cafe_culture_past_orders_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [pastOrders, setPastOrders] = useState<PastOrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as PastOrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (item: MenuItem, size?: SizeOption) => {
    const unitPrice = size ? size.price : item.price_min;
    const key = `${item.id}-${size?.label_en || 'std'}`;

    setItems((prev) => {
      const existing = prev.find((p) => p.key === key);
      if (existing) {
        return prev.map((p) => (p.key === key ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          key,
          id: item.id,
          category_id: item.category_id,
          name_en: item.name_en,
          name_kn: item.name_kn,
          size_label_en: size?.label_en,
          size_label_kn: size?.label_kn,
          unit_price: unitPrice,
          quantity: 1,
          image_url: item.image_url,
        },
      ];
    });
  };

  const updateQuantity = (key: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((p) => p.key !== key));
      return;
    }
    setItems((prev) => prev.map((p) => (p.key === key ? { ...p, quantity: qty } : p)));
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((p) => p.key !== key));
  };

  const clearCart = () => setItems([]);

  const savePastOrder = (record: PastOrderRecord) => {
    setPastOrders((prev) => {
      const next = [record, ...prev].slice(0, 5);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  };

  const clearPastOrders = () => {
    setPastOrders([]);
    localStorage.removeItem(HISTORY_KEY);
  };

  const loadPastOrder = (order: PastOrderRecord) => {
    setItems(order.items);
    setIsCartOpen(true);
  };

  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = items.reduce((acc, i) => acc + i.unit_price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setIsCartOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        loadPastOrder,
        pastOrders,
        savePastOrder,
        clearPastOrders,
        totalCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
