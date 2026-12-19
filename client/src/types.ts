export type Language = 'en' | 'kn';

export interface SizeOption {
  label_en: string;
  label_kn: string;
  price: number;
}

export interface Category {
  id: number;
  slug: string;
  name_en: string;
  name_kn: string;
  description_en: string;
  description_kn: string;
  image_url: string;
  sort_order: number;
  is_active: number | boolean;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name_en: string;
  name_kn: string;
  description_en: string;
  description_kn: string;
  price_min: number;
  price_max: number | null;
  sizes: SizeOption[];
  image_url: string;
  is_veg: boolean;
  is_bestseller: boolean;
  is_special: boolean;
  is_available: boolean;
  sort_order: number;
}

export interface CartItem {
  key: string; // `${id}-${size_label || 'std'}`
  id: number;
  category_id: number;
  name_en: string;
  name_kn: string;
  size_label_en?: string;
  size_label_kn?: string;
  unit_price: number;
  quantity: number;
  image_url: string;
}

export interface ComboOffer {
  id: number;
  title_en: string;
  title_kn: string;
  description_en: string;
  description_kn: string;
  items_text_en: string;
  items_text_kn: string;
  price: number;
  image_url: string;
  is_active: number | boolean;
}

export interface PromoBanner {
  id: number;
  title_en: string;
  title_kn: string;
  subtitle_en: string;
  subtitle_kn: string;
  badge_en: string;
  badge_kn: string;
  cta_text_en: string;
  cta_text_kn: string;
  cta_link: string;
  is_active: number | boolean;
}

export interface ReviewItem {
  id: number;
  customer_name: string;
  rating: number;
  comment: string;
  is_approved?: number;
  created_at: string;
}

export interface PastOrderRecord {
  order_code: string;
  created_at: string;
  total: number;
  items: CartItem[];
}
