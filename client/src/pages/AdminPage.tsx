import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  Check,
  LogOut,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import type { Category, ComboOffer, MenuItem, PromoBanner, ReviewItem, SizeOption } from '../types';

interface AdminUser {
  id: number;
  username: string;
  role: 'admin' | 'staff';
  displayName: string;
}

interface OrderRecord {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  order_type: string;
  delivery_address: string;
  notes: string;
  items: Array<{ name_en: string; size_label?: string; unit_price: number; quantity: number; line_total: number }>;
  total: number;
  status: string;
  created_at: string;
}

interface ReservationRecord {
  id: number;
  ref_code: string;
  customer_name: string;
  customer_phone: string;
  reservation_date: string;
  reservation_time: string;
  guests: number;
  special_requests: string;
  status: string;
}

interface EnquiryRecord {
  id: number;
  ref_code: string;
  enquiry_type: string;
  customer_name: string;
  customer_phone: string;
  event_date: string;
  guests: number;
  message: string;
  status: string;
  created_at: string;
}

function formatCustomerWhatsApp(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

interface AnalyticsData {
  totalOrders: number;
  totalRevenue: number;
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  avgOrderValue: number;
  reservationCount: number;
  topProducts: Array<{ name: string; qty: number; revenue: number }>;
  topCategories: Array<{ category: string; qty: number; revenue: number }>;
  dailySeries: Array<{ date: string; revenue: number; orders: number }>;
}

const TOKEN_KEY = 'cafe_culture_admin_token';

export const AdminPage: React.FC = () => {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState<AdminUser | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<'analytics' | 'orders' | 'menu' | 'reservations' | 'enquiries' | 'promos'>(() => {
    const p = new URLSearchParams(window.location.search).get('tab');
    if (p === 'reservations' || p === 'enquiries' || p === 'orders' || p === 'menu' || p === 'promos') {
      return p;
    }
    return 'analytics';
  });
  const [highlightRef] = useState<string>(() => new URLSearchParams(window.location.search).get('ref') || '');

  // Data
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [combos, setCombos] = useState<ComboOffer[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  // Editing item modal
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [uploading, setUploading] = useState(false);

  // New Category form
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatKn, setNewCatKn] = useState('');

  // New Combo / Banner forms
  const [comboForm, setComboForm] = useState({ title_en: '', title_kn: '', items_text_en: '', price: '' });
  const [bannerForm, setBannerForm] = useState({ title_en: '', title_kn: '', subtitle_en: '', badge_en: '' });

  const authFetch = useCallback(
    async (url: string, opts: RequestInit = {}) => {
      const resp = await fetch(url, {
        ...opts,
        headers: {
          ...(opts.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      if (resp.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setUser(null);
        throw new Error('Session expired');
      }
      return resp;
    },
    [token]
  );

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const meRes = await authFetch('/api/auth/me');
      if (!meRes.ok) return;
      const meData = await meRes.json();
      setUser(meData.user);

      const q = new URLSearchParams();
      if (fromDate) q.set('from', fromDate);
      if (toDate) q.set('to', toDate);

      const [anRes, ordRes, resRes, enqRes, menuRes, setRes] = await Promise.all([
        authFetch(`/api/admin/analytics?${q.toString()}`),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/reservations'),
        authFetch('/api/admin/enquiries'),
        authFetch('/api/admin/menu'),
        fetch('/api/settings'),
      ]);

      if (anRes.ok) setAnalytics(await anRes.json());
      if (ordRes.ok) setOrders((await ordRes.json()).orders);
      if (resRes.ok) setReservations((await resRes.json()).reservations);
      if (enqRes.ok) setEnquiries((await enqRes.json()).enquiries);
      if (menuRes.ok) {
        const md = await menuRes.json();
        setCategories(md.categories);
        setMenuItems(md.items);
      }
      if (setRes.ok) setSettings(await setRes.json());

      if (meData.user.role === 'admin') {
        const [promoRes, revRes] = await Promise.all([
          authFetch('/api/admin/promotions'),
          authFetch('/api/admin/reviews'),
        ]);
        if (promoRes.ok) {
          const pd = await promoRes.json();
          setCombos(pd.combos);
          setBanners(pd.banners);
        }
        if (revRes.ok) setReviews((await revRes.json()).reviews);
      }
    } catch {
      // handled
    }
  }, [token, authFetch, fromDate, toDate]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
  };

  const updateOrderStatus = async (id: number, status: string) => {
    await authFetch(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const updateReservationStatus = async (id: number, status: string) => {
    await authFetch(`/api/admin/reservations/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const resp = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await resp.json();
      if (resp.ok && data.url) {
        setEditingItem((prev) => (prev ? { ...prev, image_url: data.url } : prev));
      }
    } finally {
      setUploading(false);
    }
  };

  const saveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const isNew = !editingItem.id;
    const url = isNew ? '/api/admin/menu-items' : `/api/admin/menu-items/${editingItem.id}`;
    await authFetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingItem),
    });
    setEditingItem(null);
    loadAll();
  };

  const deleteMenuItem = async (id: number) => {
    await authFetch(`/api/admin/menu-items/${id}`, { method: 'DELETE' });
    loadAll();
  };

  if (!token || !user) {
    return (
      <div className="min-h-screen pt-28 pb-16 px-4 bg-[#12100E] flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl bg-[#1A1614] border border-[#FAF5EC]/15 p-8 shadow-2xl space-y-6">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#E06D2B] font-bold">
              Cafe Culture – Shivamogga
            </div>
            <h1 className="font-display text-2xl font-bold text-[#FAF5EC] mt-1">
              Staff & Admin Login
            </h1>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-[#FAF5EC]/75 mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm text-[#FAF5EC]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#FAF5EC]/75 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-sm text-[#FAF5EC]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#E06D2B] hover:bg-[#c85b1e] text-white font-semibold cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <div className="text-[11px] text-[#FAF5EC]/50 border-t border-[#FAF5EC]/10 pt-4 space-y-1">
            <div>Default Admin: <code className="text-[#D4A853]">admin</code> / <code className="text-[#D4A853]">CafeAdmin@2026</code></div>
            <div>Default Staff: <code className="text-[#D4A853]">staff</code> / <code className="text-[#D4A853]">CafeStaff@2026</code></div>
          </div>
        </div>
      </div>
    );
  }

  const maxRev = Math.max(1, ...(analytics?.dailySeries.map((d) => d.revenue) || [1]));

  return (
    <div className="min-h-screen pt-24 pb-16 bg-[#12100E] text-[#FAF5EC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1A1614] border border-[#FAF5EC]/10 rounded-2xl p-5">
          <div>
            <h1 className="font-display text-2xl font-bold">Cafe Culture Dashboard</h1>
            <p className="text-xs text-[#FAF5EC]/60">
              Signed in as <span className="text-[#D4A853] font-semibold">{user.displayName}</span> ({user.role})
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF5EC]/10 hover:bg-[#FAF5EC]/20 text-xs font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 text-red-200 text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarCheck },
              { id: 'enquiries', label: `Enquiries & Reviews`, icon: MessageSquare },
              ...(user.role === 'admin'
                ? [
                    { id: 'menu', label: `Menu & Categories (${menuItems.length})`, icon: UtensilsCrossed },
                    { id: 'promos', label: 'Combos, Banners & Settings', icon: SettingsIcon },
                  ]
                : []),
            ] as const
          ).map((tItem) => {
            const Icon = tItem.icon;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  tab === tItem.id
                    ? 'bg-[#E06D2B] text-white'
                    : 'bg-[#1A1614] text-[#FAF5EC]/75 border border-[#FAF5EC]/10 hover:border-[#E06D2B]/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tItem.label}</span>
              </button>
            );
          })}
        </div>

        {/* ANALYTICS TAB */}
        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 bg-[#1A1614] border border-[#FAF5EC]/10 rounded-2xl p-4">
              <span className="text-xs font-semibold text-[#D4A853]">Date Filter:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#241E1A] border border-[#FAF5EC]/15 text-xs"
              />
              <span className="text-xs text-[#FAF5EC]/50">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#241E1A] border border-[#FAF5EC]/15 text-xs"
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                  }}
                  className="text-xs text-[#E06D2B] underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Orders', value: analytics.totalOrders },
                { label: 'Daily Revenue', value: `₹${analytics.dailyRevenue}` },
                { label: 'Weekly Revenue', value: `₹${analytics.weeklyRevenue}` },
                { label: 'Monthly Revenue', value: `₹${analytics.monthlyRevenue}` },
                { label: 'Avg Order Value', value: `₹${analytics.avgOrderValue}` },
                { label: 'Reservations', value: analytics.reservationCount },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-4"
                >
                  <div className="text-[11px] uppercase tracking-wider text-[#FAF5EC]/55">
                    {stat.label}
                  </div>
                  <div className="font-display text-2xl font-bold text-[#D4A853] mt-1">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Revenue Bar Chart */}
              <div className="lg:col-span-2 rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5">
                <h3 className="font-display text-lg font-bold mb-4">Daily Revenue Trend</h3>
                {analytics.dailySeries.length === 0 ? (
                  <p className="text-xs text-[#FAF5EC]/50 py-10 text-center">
                    No order data yet for the selected period.
                  </p>
                ) : (
                  <div className="flex items-end gap-3 h-48 pt-4">
                    {analytics.dailySeries.map((d) => (
                      <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] text-[#D4A853] font-semibold">₹{d.revenue}</span>
                        <div
                          className="w-full max-w-[40px] rounded-t-lg bg-gradient-to-t from-[#E06D2B] to-[#F28C38] transition-all"
                          style={{ height: `${Math.max(8, (d.revenue / maxRev) * 100)}%` }}
                        />
                        <span className="text-[10px] text-[#FAF5EC]/60">{d.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Top Products & Categories */}
              <div className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5 space-y-5">
                <div>
                  <h3 className="font-display text-base font-bold mb-2">Bestselling Products</h3>
                  {analytics.topProducts.length === 0 ? (
                    <p className="text-xs text-[#FAF5EC]/50">No orders recorded yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {analytics.topProducts.map((p) => (
                        <div key={p.name} className="flex justify-between">
                          <span className="truncate pr-2">{p.name}</span>
                          <span className="text-[#D4A853] font-semibold shrink-0">
                            {p.qty} sold · ₹{p.revenue}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="pt-4 border-t border-[#FAF5EC]/10">
                  <h3 className="font-display text-base font-bold mb-2">Popular Categories</h3>
                  {analytics.topCategories.length === 0 ? (
                    <p className="text-xs text-[#FAF5EC]/50">No category data yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {analytics.topCategories.map((c) => (
                        <div key={c.category} className="flex justify-between">
                          <span>{c.category}</span>
                          <span className="text-[#E06D2B] font-semibold">{c.qty} items</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl bg-[#1A1614] p-8 text-center text-sm text-[#FAF5EC]/60">
                No incoming orders yet.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-bold text-[#D4A853]">{ord.order_code}</span>
                      <span className="text-sm font-semibold">{ord.customer_name}</span>
                      <span className="text-xs text-[#FAF5EC]/60">{ord.customer_phone}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF5EC]/10 text-[11px] uppercase">
                        {ord.order_type}
                      </span>
                    </div>
                    <div className="text-xs text-[#FAF5EC]/75">
                      {ord.items
                        .map((i) => `${i.quantity}× ${i.name_en}${i.size_label ? ` (${i.size_label})` : ''}`)
                        .join(', ')}
                    </div>
                    {ord.delivery_address && (
                      <div className="text-xs text-[#FAF5EC]/60">Address: {ord.delivery_address}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-lg font-bold text-[#E06D2B]">₹{ord.total}</span>
                    <select
                      value={ord.status}
                      onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-xs font-semibold"
                    >
                      <option value="pending_whatsapp">Pending WhatsApp</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* RESERVATIONS TAB */}
        {tab === 'reservations' && (
          <div className="space-y-4">
            {reservations.length === 0 ? (
              <div className="rounded-2xl bg-[#1A1614] p-8 text-center text-sm text-[#FAF5EC]/60">
                No table reservations yet.
              </div>
            ) : (
              reservations.map((r) => {
                const isHighlighted = highlightRef && r.ref_code === highlightRef;
                const isAccepted = r.status === 'accepted' || r.status === 'confirmed';
                return (
                  <div
                    key={r.id}
                    className={`rounded-2xl bg-[#1A1614] border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                      isHighlighted ? 'border-[#D4A853] ring-2 ring-[#D4A853]/30' : 'border-[#FAF5EC]/10'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-bold text-[#D4A853]">{r.ref_code}</span>
                        <span className="font-semibold text-sm">{r.customer_name}</span>
                        <span className="text-xs text-[#FAF5EC]/60">{r.customer_phone}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            isAccepted
                              ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                              : r.status === 'cancelled'
                              ? 'bg-red-600/20 text-red-300 border border-red-500/40'
                              : 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#FAF5EC]/75 mt-1">
                        {r.reservation_date} at {r.reservation_time} · {r.guests} Guests
                        {r.special_requests ? ` · "${r.special_requests}"` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateReservationStatus(r.id, 'accepted');
                          const msg = `Hello ${r.customer_name}! Your table reservation at Cafe Culture – Bites n Brews (Ref: ${r.ref_code}) for ${r.reservation_date} at ${r.reservation_time} (${r.guests} guests) is ACCEPTED & CONFIRMED! We look forward to hosting you.`;
                          window.open(formatCustomerWhatsApp(r.customer_phone, msg), '_blank', 'noopener,noreferrer');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{isAccepted ? 'Resend WhatsApp Confirmation' : 'Accept & Confirm on WhatsApp'}</span>
                      </button>
                      <select
                        value={r.status}
                        onChange={(e) => updateReservationStatus(r.id, e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-xs font-semibold"
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted (WhatsApp Confirmed)</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="seated">Seated</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ENQUIRIES & REVIEWS TAB */}
        {tab === 'enquiries' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="font-display text-xl font-bold">Birthday, Party & Event Bookings</h3>
              {enquiries.length === 0 ? (
                <p className="text-xs text-[#FAF5EC]/50">No party or event bookings yet.</p>
              ) : (
                enquiries.map((enq) => {
                  const isHighlighted = highlightRef && enq.ref_code === highlightRef;
                  const isAccepted = enq.status === 'accepted' || enq.status === 'booked';
                  return (
                    <div
                      key={enq.id}
                      className={`rounded-2xl bg-[#1A1614] border p-4 space-y-2.5 ${
                        isHighlighted ? 'border-[#D4A853] ring-2 ring-[#D4A853]/30' : 'border-[#FAF5EC]/10'
                      }`}
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {enq.ref_code && (
                            <span className="text-xs font-bold text-[#D4A853]">{enq.ref_code}</span>
                          )}
                          <span className="font-semibold text-sm">
                            {enq.customer_name} ({enq.customer_phone})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              isAccepted
                                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {enq.status}
                          </span>
                        </div>
                        <select
                          value={enq.status}
                          onChange={async (e) => {
                            await authFetch(`/api/admin/enquiries/${enq.id}/status`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: e.target.value }),
                            });
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#241E1A] text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="new">New</option>
                          <option value="accepted">Accepted (WhatsApp Confirmed)</option>
                          <option value="contacted">Contacted</option>
                          <option value="booked">Booked</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                      <div className="text-xs text-[#D4A853]">
                        Date: {enq.event_date || 'Flexible'} · Guests: {enq.guests}
                      </div>
                      {enq.message && <p className="text-xs text-[#FAF5EC]/75">{enq.message}</p>}
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/enquiries/${enq.id}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'accepted' }),
                          });
                          loadAll();
                          const msg = `Hello ${enq.customer_name}! Your party/event booking at Cafe Culture – Bites n Brews${enq.ref_code ? ` (Ref: ${enq.ref_code})` : ''} for ${enq.event_date || 'your chosen date'} (${enq.guests} guests) is ACCEPTED!`;
                          window.open(formatCustomerWhatsApp(enq.customer_phone, msg), '_blank', 'noopener,noreferrer');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{isAccepted ? 'Resend WhatsApp Confirmation' : 'Accept & Confirm on WhatsApp'}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {user.role === 'admin' && (
              <div className="space-y-3">
                <h3 className="font-display text-xl font-bold">Review Moderation</h3>
                {reviews.length === 0 ? (
                  <p className="text-xs text-[#FAF5EC]/50">No customer reviews submitted yet.</p>
                ) : (
                  reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-4 flex justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {rev.customer_name} · {rev.rating}★
                        </div>
                        <p className="text-xs text-[#FAF5EC]/75 mt-1">{rev.comment}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/reviews/${rev.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ is_approved: !rev.is_approved }),
                            });
                            loadAll();
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            rev.is_approved ? 'bg-emerald-700 text-white' : 'bg-[#241E1A] text-[#FAF5EC]/70'
                          }`}
                        >
                          {rev.is_approved ? 'Approved' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/reviews/${rev.id}`, { method: 'DELETE' });
                            loadAll();
                          }}
                          className="p-1.5 text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* MENU & CATEGORIES TAB */}
        {tab === 'menu' && user.role === 'admin' && (
          <div className="space-y-6">
            {/* Add Category + Add Dish */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1A1614] border border-[#FAF5EC]/10 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="New Category (English)"
                  value={newCatEn}
                  onChange={(e) => setNewCatEn(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-xs"
                />
                <input
                  type="text"
                  placeholder="Kannada Name"
                  value={newCatKn}
                  onChange={(e) => setNewCatKn(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#241E1A] border border-[#FAF5EC]/15 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newCatEn || !newCatKn) return;
                    await authFetch('/api/admin/categories', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name_en: newCatEn, name_kn: newCatKn }),
                    });
                    setNewCatEn('');
                    setNewCatKn('');
                    loadAll();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FAF5EC]/10 hover:bg-[#FAF5EC]/20 text-xs font-semibold cursor-pointer"
                >
                  + Add Category
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setEditingItem({
                    category_id: categories[0]?.id,
                    name_en: '',
                    name_kn: '',
                    description_en: '',
                    description_kn: '',
                    price_min: 149,
                    price_max: null,
                    sizes: [],
                    image_url: '/images/hero-feast.jpg',
                    is_bestseller: false,
                    is_special: false,
                    is_available: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#E06D2B] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Menu Item
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3">
                    <img
                      src={item.image_url}
                      alt={item.name_en}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm truncate">{item.name_en}</div>
                      <div className="text-xs text-[#FAF5EC]/60 truncate">{item.name_kn}</div>
                      <div className="text-xs text-[#D4A853] font-bold mt-1">
                        ₹{item.price_min}
                        {item.price_max ? `–${item.price_max}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#FAF5EC]/10 text-xs">
                    <span className={item.is_available ? 'text-emerald-400' : 'text-red-400'}>
                      {item.is_available ? 'Available' : 'Hidden'}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="px-3 py-1 rounded-lg bg-[#FAF5EC]/10 hover:bg-[#E06D2B] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMenuItem(item.id)}
                        className="p-1.5 text-red-400 hover:bg-red-950/40 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROMOS & SETTINGS TAB */}
        {tab === 'promos' && user.role === 'admin' && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Combos */}
            <div className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5 space-y-4">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D4A853]" /> Combo Offers
              </h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Combo Title (EN)"
                  value={comboForm.title_en}
                  onChange={(e) => setComboForm({ ...comboForm, title_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="text"
                  placeholder="Combo Title (KN)"
                  value={comboForm.title_kn}
                  onChange={(e) => setComboForm({ ...comboForm, title_kn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="text"
                  placeholder="Included items (e.g. Pasta + Mojito)"
                  value={comboForm.items_text_en}
                  onChange={(e) => setComboForm({ ...comboForm, items_text_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="number"
                  placeholder="Combo Price (₹)"
                  value={comboForm.price}
                  onChange={(e) => setComboForm({ ...comboForm, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!comboForm.title_en || !comboForm.price) return;
                    await authFetch('/api/admin/combos', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        ...comboForm,
                        items_text_kn: comboForm.items_text_en,
                      }),
                    });
                    setComboForm({ title_en: '', title_kn: '', items_text_en: '', price: '' });
                    loadAll();
                  }}
                  className="w-full py-2 rounded-xl bg-[#E06D2B] text-white text-xs font-semibold cursor-pointer"
                >
                  Create Combo
                </button>
              </div>
              <div className="space-y-2 pt-2">
                {combos.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs bg-[#241E1A] p-2.5 rounded-xl">
                    <span>{c.title_en} (₹{c.price})</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/combos/${c.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Promotional Banners */}
            <div className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5 space-y-4">
              <h3 className="font-display text-lg font-bold">Promotional Banners</h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Banner Title (EN)"
                  value={bannerForm.title_en}
                  onChange={(e) => setBannerForm({ ...bannerForm, title_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="text"
                  placeholder="Banner Title (KN)"
                  value={bannerForm.title_kn}
                  onChange={(e) => setBannerForm({ ...bannerForm, title_kn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="text"
                  placeholder="Subtitle (EN)"
                  value={bannerForm.subtitle_en}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <input
                  type="text"
                  placeholder="Badge (e.g. Weekend Special)"
                  value={bannerForm.badge_en}
                  onChange={(e) => setBannerForm({ ...bannerForm, badge_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!bannerForm.title_en) return;
                    await authFetch('/api/admin/banners', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(bannerForm),
                    });
                    setBannerForm({ title_en: '', title_kn: '', subtitle_en: '', badge_en: '' });
                    loadAll();
                  }}
                  className="w-full py-2 rounded-xl bg-[#D4A853] text-[#12100E] text-xs font-bold cursor-pointer"
                >
                  Publish Banner
                </button>
              </div>
              <div className="space-y-2 pt-2">
                {banners.map((b) => (
                  <div key={b.id} className="flex items-center justify-between text-xs bg-[#241E1A] p-2.5 rounded-xl">
                    <span className="truncate pr-2">{b.title_en}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Cafe Availability Settings */}
            <div className="rounded-2xl bg-[#1A1614] border border-[#FAF5EC]/10 p-5 space-y-4">
              <h3 className="font-display text-lg font-bold">Order Channels & Hours</h3>
              {(['dine_in_enabled', 'takeaway_enabled'] as const).map((key) => (
                <label key={key} className="flex items-center justify-between text-xs bg-[#241E1A] p-3 rounded-xl cursor-pointer">
                  <span className="capitalize">{key.replace('_enabled', '').replace('_', ' ')}</span>
                  <input
                    type="checkbox"
                    checked={settings[key] !== 'false'}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, [key]: e.target.checked ? 'true' : 'false' }))
                    }
                    className="accent-[#E06D2B]"
                  />
                </label>
              ))}
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Opening Hours (EN)</label>
                <input
                  type="text"
                  value={settings.opening_hours_en || ''}
                  onChange={(e) => setSettings({ ...settings, opening_hours_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  await authFetch('/api/admin/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(settings),
                  });
                  loadAll();
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" /> Save Settings
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit / Add Menu Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveMenuItem}
            className="bg-[#1A1614] border border-[#FAF5EC]/15 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold">
              {editingItem.id ? 'Edit Menu Item' : 'Add Menu Item'}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Name (English) *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name_en || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, name_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Name (Kannada)</label>
                <input
                  type="text"
                  value={editingItem.name_kn || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, name_kn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Category</label>
                <select
                  value={editingItem.category_id || categories[0]?.id}
                  onChange={(e) => setEditingItem({ ...editingItem, category_id: Number(e.target.value) })}
                  className="w-full px-2 py-2 rounded-xl bg-[#241E1A] text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Price Min (₹) *</label>
                <input
                  type="number"
                  required
                  value={editingItem.price_min ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, price_min: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#FAF5EC]/70 mb-1">Price Max (₹)</label>
                <input
                  type="number"
                  value={editingItem.price_max ?? ''}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      price_max: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
              </div>
            </div>

            {/* Size-to-Price Configuration */}
            <div className="space-y-2 border-t border-[#FAF5EC]/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D4A853]">Size-to-Price Options</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingItem({
                      ...editingItem,
                      sizes: [
                        ...(editingItem.sizes || []),
                        { label_en: 'Medium', label_kn: 'ಮಧ್ಯಮ', price: editingItem.price_min || 199 },
                      ],
                    })
                  }
                  className="text-xs text-[#E06D2B] cursor-pointer"
                >
                  + Add Size
                </button>
              </div>
              {(editingItem.sizes || []).map((sz: SizeOption, idx: number) => (
                <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Size EN"
                    value={sz.label_en}
                    onChange={(e) => {
                      const next = [...(editingItem.sizes || [])];
                      next[idx] = { ...sz, label_en: e.target.value };
                      setEditingItem({ ...editingItem, sizes: next });
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#241E1A] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Size KN"
                    value={sz.label_kn}
                    onChange={(e) => {
                      const next = [...(editingItem.sizes || [])];
                      next[idx] = { ...sz, label_kn: e.target.value };
                      setEditingItem({ ...editingItem, sizes: next });
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#241E1A] text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Price"
                    value={sz.price}
                    onChange={(e) => {
                      const next = [...(editingItem.sizes || [])];
                      next[idx] = { ...sz, price: Number(e.target.value) };
                      setEditingItem({ ...editingItem, sizes: next });
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#241E1A] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (editingItem.sizes || []).filter((_, i) => i !== idx);
                      setEditingItem({ ...editingItem, sizes: next });
                    }}
                    className="text-xs text-red-400 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <label className="block text-xs text-[#FAF5EC]/70">Food Image</label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={editingItem.image_url || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, image_url: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#241E1A] text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF5EC]/10 hover:bg-[#FAF5EC]/20 text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.is_bestseller)}
                  onChange={(e) => setEditingItem({ ...editingItem, is_bestseller: e.target.checked })}
                />
                Bestseller
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.is_special)}
                  onChange={(e) => setEditingItem({ ...editingItem, is_special: e.target.checked })}
                />
                Cafe Special
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.is_available !== false}
                  onChange={(e) => setEditingItem({ ...editingItem, is_available: e.target.checked })}
                />
                Available
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#FAF5EC]/10">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF5EC]/10 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#E06D2B] text-white text-xs font-semibold cursor-pointer"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
