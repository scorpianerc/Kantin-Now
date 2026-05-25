'use client';
import { useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

interface Menu {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  image: string | null;
  isAvailable: boolean;
  seller: {
    id: string;
    name: string;
    storeImage: string | null;
    stand: { id: string; name: string; description: string | null } | null;
  };
}

interface CartItem {
  menu: Menu;
  quantity: number;
}

interface ShuffleItem {
  name: string;
  category: string;
  description: string;
  price: string;
  soldCount: number;
  bgClass: string;
  icon: ReactNode;
  image?: string | null;
}

const SHUFFLE_ITEMS: ShuffleItem[] = [
  {
    name: 'Es Latte Macchiato',
    category: 'Minuman',
    description: 'Espresso disiram susu dingin creamy dengan buih lembut di atasnya.',
    price: 'Rp 22.000',
    soldCount: 85,
    bgClass: 'from-amber-800 to-amber-950',
    icon: (
      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
      </svg>
    )
  },
  {
    name: 'Nasi Ayam Rica-Rica',
    category: 'Makanan',
    description: 'Nasi hangat disajikan dengan potongan ayam berbumbu rica pedas khas Manado yang menggugah selera.',
    price: 'Rp 25.000',
    soldCount: 142,
    bgClass: 'from-orange-800 to-orange-950',
    icon: (
      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
      </svg>
    )
  },
  {
    name: 'Roti Bakar Cokelat Keju',
    category: 'Camilan',
    description: 'Roti bakar tebal dengan isian cokelat lumer dan parutan keju melimpah.',
    price: 'Rp 15.000',
    soldCount: 96,
    bgClass: 'from-amber-600 to-amber-800',
    icon: (
      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
      </svg>
    )
  }
];

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [stands, setStands] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [activeStand, setActiveStand] = useState('Semua');
  const [showMobileCart, setShowMobileCart] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  // Visual Shuffle States
  const [shuffleItems, setShuffleItems] = useState<any[]>(SHUFFLE_ITEMS);
  const [shuffleIndex, setShuffleIndex] = useState(0);

  useEffect(() => {
    fetchInitialData();
    
    // Auto-scroll illustration card every 5s
    const timer = setInterval(() => {
      setShuffleIndex(prev => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Reset page when category or stand changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, activeStand]);

  const fetchInitialData = async () => {
    try {
      // Get Profile (BFF)
      const profileRes = await fetch('/api/backend/auth/profile');
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setProfile(profileData.user);
      }

      // Get Available Menu (BFF)
      const menuRes = await fetch('/api/backend/menu');
      if (menuRes.ok) {
        const menuData = await menuRes.json();
        setMenus(menuData.menus || []);

        // Dynamic update shuffle items if real items are available
        const foodItems = menuData.menus.filter((m: Menu) => m.category?.toLowerCase() === 'makanan' && m.image).slice(0, 1);
        const drinkItems = menuData.menus.filter((m: Menu) => m.category?.toLowerCase() === 'minuman' && m.image).slice(0, 1);
        const snackItems = menuData.menus.filter((m: Menu) => m.category?.toLowerCase() === 'camilan' && m.image).slice(0, 1);

        const newShuffle = [...SHUFFLE_ITEMS];
        if (drinkItems[0]) {
          newShuffle[0] = {
            ...newShuffle[0],
            name: drinkItems[0].name,
            description: drinkItems[0].description || newShuffle[0].description,
            price: `Rp ${drinkItems[0].price.toLocaleString('id-ID')}`,
            image: drinkItems[0].image
          };
        }
        if (foodItems[0]) {
          newShuffle[1] = {
            ...newShuffle[1],
            name: foodItems[0].name,
            description: foodItems[0].description || newShuffle[1].description,
            price: `Rp ${foodItems[0].price.toLocaleString('id-ID')}`,
            image: foodItems[0].image
          };
        }
        if (snackItems[0]) {
          newShuffle[2] = {
            ...newShuffle[2],
            name: snackItems[0].name,
            description: snackItems[0].description || newShuffle[2].description,
            price: `Rp ${snackItems[0].price.toLocaleString('id-ID')}`,
            image: snackItems[0].image
          };
        }
        setShuffleItems(newShuffle);
      }

      // Get Active Stands (BFF)
      const standsRes = await fetch('/api/backend/stands');
      if (standsRes.ok) {
        const standsData = await standsRes.json();
        setStands(standsData.stands || []);
      }

      // Get Top Selling Menus (BFF)
      const topRes = await fetch('/api/backend/menu/top-selling');
      if (topRes.ok) {
        const topData = await topRes.json();
        if (topData.menus && topData.menus.length > 0) {
          const bgClasses = [
            'from-amber-800 to-amber-950',
            'from-orange-800 to-orange-950',
            'from-amber-600 to-amber-800'
          ];
          
          const newShuffle = topData.menus.map((m: any, idx: number) => ({
            name: m.name,
            category: m.category || 'Terlaris',
            description: m.description || 'Menu favorit mahasiswa hari ini.',
            price: `Rp ${m.price.toLocaleString('id-ID')}`,
            soldCount: m.soldCount || 0,
            bgClass: bgClasses[idx % bgClasses.length],
            image: m.image,
            icon: (
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            )
          }));
          setShuffleItems(newShuffle);
        }
      }
    } catch (error) {
      console.error('Fetch Initial Data Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (menu: Menu) => {
    setCart(prev => {
      const existing = prev.find(item => item.menu.id === menu.id);
      if (existing) {
        // limit quantity max 10
        if (existing.quantity >= 10) return prev;
        return prev.map(item =>
          item.menu.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      // Cannot add menus from different canteens at once to prevent split payments
      if (prev.length > 0 && prev[0].menu.seller.id !== menu.seller.id) {
        alert('Maaf, Anda hanya bisa memesan dari 1 kantin dalam sekali transaksi untuk mempermudah pengiriman.');
        return prev;
      }
      return [...prev, { menu, quantity: 1 }];
    });
  };

  const removeFromCart = (menuId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.menu.id === menuId);
      if (!existing) return prev;
      if (existing.quantity === 1) {
        return prev.filter(item => item.menu.id !== menuId);
      }
      return prev.map(item =>
        item.menu.id === menuId ? { ...item, quantity: item.quantity - 1 } : item
      );
    });
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.menu.price * item.quantity, 0);

  const handleOrder = async () => {
    if (!profile) {
      router.push('/login');
      return;
    }
    if (cart.length === 0) return;

    setOrdering(true);
    try {
      const sellerId = cart[0].menu.seller.id;
      const items = cart.map(item => ({
        menuId: item.menu.id,
        quantity: item.quantity
      }));

      const res = await fetch('/api/backend/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId, items, customerName: profile.name, totalAmount })
      });

      const data = await res.json();
      if (res.ok) {
        if (data.snapToken) {
          // @ts-ignore
          window.snap.pay(data.snapToken, {
            onSuccess: function () {
              alert('Pembayaran sukses!');
              setCart([]);
              setShowMobileCart(false);
            },
            onPending: function () {
              alert('Menunggu pembayaran!');
              setCart([]);
              setShowMobileCart(false);
            },
            onError: function () {
              alert('Pembayaran gagal!');
            }
          });
        } else {
          alert('Pesanan berhasil dibuat!');
          setCart([]);
          setShowMobileCart(false);
        }
      } else {
        alert(data.error || 'Gagal membuat pesanan');
      }
    } catch {
      alert('Terjadi kesalahan');
    } finally {
      setOrdering(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/backend/auth/logout', { method: 'POST' });
    setProfile(null);
  };

  // Get unique categories
  const categories = ['Semua', ...Array.from(new Set(menus.map(m => m.category).filter(Boolean))) as string[]];

  // Filter menus by category and stand
  const filteredMenus = menus.filter(m => {
    const matchesCategory = activeCategory === 'Semua' || m.category === activeCategory;
    const matchesStand = activeStand === 'Semua' || m.seller.stand?.id === activeStand;
    return matchesCategory && matchesStand;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredMenus.length / itemsPerPage);
  const paginatedMenus = filteredMenus.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Group by seller (using paginated menus)
  const menusBySeller = paginatedMenus.reduce((acc, menu) => {
    const sellerName = menu.seller.name;
    if (!acc[sellerName]) acc[sellerName] = [];
    acc[sellerName].push(menu);
    return acc;
  }, {} as Record<string, Menu[]>);

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col">
        <Navbar profile={null} onLogout={() => {}} />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-sb-green border-t-transparent rounded-full animate-spin" />
            <p className="text-black-58 text-[14px]">Memuat menu...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-sb-canvas">
      <Script
        src={process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true' ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js'}
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
        strategy="afterInteractive"
      />

      <Navbar profile={profile} onLogout={handleLogout} />

      {/* Hero Section */}
      <section className="bg-sb-house text-white overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row items-center min-h-[400px] md:min-h-[500px] py-16 md:py-24 lg:py-20 gap-8 lg:gap-16">
            {/* Text Content — 60% */}
            <div className="flex-1 lg:max-w-[60%] animate-fade-in-up">
              <h1 className="text-[36px] md:text-[50px] lg:text-[64px] font-semibold leading-[1.1] tracking-tight mb-4 md:mb-6">
                Pesan Makanan Kampus,{' '}
                <span className="text-sb-light">Tanpa Antri.</span>
              </h1>
              <p className="text-[16px] md:text-[19px] text-white/70 leading-relaxed max-w-xl mb-8">
                Pilih menu dari berbagai kantin kampus, bayar online lewat Midtrans, dan ambil pesananmu saat sudah siap.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="bg-white text-sb-accent font-semibold text-[16px] px-8 py-[14px] rounded-[50px] active:scale-95 transition-all hover:bg-white/90"
                >
                  Lihat Menu
                </button>
                {!profile && (
                  <button
                    onClick={() => router.push('/login')}
                    className="text-white font-semibold text-[16px] px-8 py-[14px] rounded-[50px] border border-white active:scale-95 transition-all hover:bg-white/10"
                  >
                    Daftar Gratis
                  </button>
                )}
              </div>
            </div>

            {/* Illustration (Shuffle Card) — 40% */}
            {shuffleItems.length > 0 && shuffleItems[shuffleIndex] && (
              <div className="hidden lg:flex flex-1 justify-center items-center animate-fade-in animate-duration-500" style={{ animationDelay: '200ms' }}>
                <div className="relative w-full max-w-[280px]">
                  {/* Decorative background glow */}
                  <div className="absolute -top-8 -left-8 w-36 h-36 rounded-full bg-sb-accent/25 blur-2xl animate-pulse" />
                  <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-sb-light/15 blur-xl" />

                  {/* Animated Shuffle Card */}
                  <div className={`relative bg-gradient-to-br ${shuffleItems[shuffleIndex].bgClass} border border-white/20 rounded-2xl p-6 shadow-2xl overflow-hidden transition-all duration-700 min-h-[310px] flex flex-col justify-between transform hover:scale-[1.03] animate-fade-in`}>
                    {/* Floating category badge */}
                    <div className="flex justify-between items-center z-10">
                      <span className="inline-flex text-[10px] font-bold bg-white/20 text-white px-2.5 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-md">
                        {shuffleItems[shuffleIndex].category}
                      </span>
                      <span className="inline-flex text-[10px] font-bold text-sb-light bg-black/30 px-2.5 py-0.5 rounded-full backdrop-blur-md">
                        Terlaris ({shuffleItems[shuffleIndex].soldCount})
                      </span>
                    </div>

                    {/* Centered Glowing SVG Illustration / Menu Image */}
                    <div className="my-3 flex justify-center items-center z-10 transition-transform duration-500 scale-100 hover:scale-110">
                      <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10 relative shadow-inner overflow-hidden">
                        {shuffleItems[shuffleIndex].image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={shuffleItems[shuffleIndex].image}
                            alt={shuffleItems[shuffleIndex].name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          shuffleItems[shuffleIndex].icon
                        )}
                      </div>
                    </div>

                    {/* Info block */}
                    <div className="space-y-1 z-10">
                      <h3 className="text-[16px] font-bold text-white tracking-tight leading-snug">
                        {shuffleItems[shuffleIndex].name}
                      </h3>
                      <p className="text-[12px] text-white/70 leading-normal font-normal line-clamp-2">
                        {shuffleItems[shuffleIndex].description}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-white/10 mt-2">
                        <span className="text-[18px] md:text-[22px] font-bold text-white">
                          {shuffleItems[shuffleIndex].price}
                        </span>
                      </div>
                    </div>

                    {/* Shuffle Dots Indicator */}
                    <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1.5 z-10">
                      {shuffleItems.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setShuffleIndex(idx)}
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                            shuffleIndex === idx ? 'bg-white w-3' : 'bg-white/40'
                          }`}
                          aria-label={`Pilih menu ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu-section" className="flex-1">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 lg:py-16">
          <div className="flex flex-col lg:flex-row gap-10">
            {/* Menu List */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-[28px] md:text-[36px] font-semibold text-sb-green leading-[1.2]">
                    Menu
                  </h2>
                  <p className="text-[16px] text-black-58 mt-1">
                    {filteredMenus.length} item tersedia dari {new Set(filteredMenus.map(m => m.seller.id)).size} kantin
                  </p>
                </div>
              </div>

              {/* Stand Filter */}
              {stands.length > 0 && (
                <div className="mb-6">
                  <span className="block text-[12px] font-bold text-black-58 uppercase tracking-wider mb-2">Pilih Stand / Gerai</span>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                    <button
                      onClick={() => setActiveStand('Semua')}
                      className={`whitespace-nowrap text-[13px] font-semibold px-4 py-[6px] rounded-[50px] border transition-all active:scale-95 flex items-center gap-1.5 ${
                        activeStand === 'Semua'
                          ? 'bg-sb-green text-white border-sb-green shadow-sm'
                          : 'bg-white text-black-87 border-gray-200 hover:border-sb-green hover:text-sb-green'
                      }`}
                    >
                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      <span>Semua Stand</span>
                    </button>
                    {stands.map(stand => (
                      <button
                        key={stand.id}
                        onClick={() => setActiveStand(stand.id)}
                        className={`whitespace-nowrap text-[13px] font-semibold px-4 py-[6px] rounded-[50px] border transition-all active:scale-95 flex items-center gap-1.5 ${
                          activeStand === stand.id
                            ? 'bg-sb-green text-white border-sb-green shadow-sm'
                            : 'bg-white text-black-87 border-gray-200 hover:border-sb-green hover:text-sb-green'
                        }`}
                      >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span>{stand.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category Filter */}
              {categories.length > 1 && (
                <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-none">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`whitespace-nowrap text-[14px] font-semibold px-5 py-[7px] rounded-[50px] border transition-all active:scale-95 ${
                        activeCategory === cat
                          ? 'bg-sb-accent text-white border-sb-accent'
                          : 'bg-white text-black-87 border-gray-200 hover:border-sb-accent hover:text-sb-accent'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {/* Empty State */}
              {Object.keys(menusBySeller).length === 0 && (
                <div className="text-center py-20 animate-fade-in">
                  <div className="w-20 h-20 bg-sb-ceramic rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-black-58" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <h3 className="text-[19px] font-semibold text-black-87 mb-2">Belum ada menu tersedia</h3>
                  <p className="text-[16px] text-black-58">Menu akan muncul saat penjual mulai berjualan.</p>
                </div>
              )}

              {/* Menu Cards by Seller */}
              <div className="space-y-12 stagger-children">
                {Object.entries(menusBySeller).map(([sellerName, sellerMenus]) => (
                  <div key={sellerName} className="animate-fade-in-up">
                    {/* Seller Header */}
                    <div className="flex items-center gap-4 mb-6 bg-white p-4 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.12)]">
                      {sellerMenus[0]?.seller.storeImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          src={sellerMenus[0].seller.storeImage} 
                          alt={sellerName} 
                          className="w-12 h-12 rounded-full object-cover shrink-0 border border-gray-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-sb-house flex items-center justify-center text-white font-bold text-[18px] shrink-0">
                          {sellerName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-[19px] font-bold text-black-87">{sellerName}</h3>
                          {sellerMenus[0]?.seller.stand && (
                            <span className="inline-flex text-[11px] font-bold bg-sb-light text-sb-green px-2 py-0.5 rounded-full uppercase tracking-wide">
                              {sellerMenus[0].seller.stand.name}
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-black-58">{sellerMenus.length} menu makanan & minuman</p>
                      </div>
                    </div>

                    {/* Menu Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
                      {sellerMenus.map(menu => {
                        const inCart = cart.find(item => item.menu.id === menu.id);
                        return (
                          <div
                            key={menu.id}
                            className="group bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] hover:shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_4px_8px_rgba(0,0,0,0.12)] transition-shadow flex flex-col overflow-hidden"
                          >
                            {/* Card Image Area */}
                            {menu.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={menu.image} alt={menu.name} className="h-44 w-full object-cover" />
                            ) : (
                              <div className="h-3 bg-gradient-to-r from-sb-green via-sb-accent to-sb-uplift" />
                            )}

                            <div className="p-5 flex flex-col flex-1">
                              <div className="flex-1">
                                {menu.category && (
                                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-sb-accent bg-sb-light/40 px-2 py-0.5 rounded-full mb-2">
                                    {menu.category}
                                  </span>
                                )}
                                <h4 className="text-[17px] font-semibold text-black-87 leading-snug">{menu.name}</h4>
                                {menu.description && (
                                  <p className="text-[14px] text-black-58 mt-1.5 leading-relaxed line-clamp-2">{menu.description}</p>
                                )}
                              </div>

                              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                                <p className="text-[16px] font-bold text-black-87">
                                  Rp {menu.price.toLocaleString('id-ID')}
                                </p>
                                {inCart ? (
                                  <div className="flex items-center gap-2 bg-sb-ceramic rounded-[50px] p-0.5">
                                    <button
                                      onClick={() => removeFromCart(menu.id)}
                                      className="w-[30px] h-[30px] bg-white rounded-full text-black-87 font-bold shadow-sm hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center text-[16px]"
                                    >
                                      −
                                    </button>
                                    <span className="text-[14px] font-bold w-5 text-center text-black-87">{inCart.quantity}</span>
                                    <button
                                      onClick={() => addToCart(menu)}
                                      className="w-[30px] h-[30px] bg-white rounded-full text-black-87 font-bold shadow-sm hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center text-[16px]"
                                    >
                                      +
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => addToCart(menu)}
                                    className="bg-sb-accent text-white text-[14px] font-semibold px-5 py-[7px] rounded-[50px] active:scale-95 transition-all hover:bg-[#00623e]"
                                  >
                                    Tambah
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex justify-center items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-full border border-gray-200 text-black-58 hover:bg-white hover:text-sb-accent hover:border-sb-accent disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-black-58 disabled:hover:border-gray-200 transition-all active:scale-90"
                    aria-label="Previous page"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>

                  <div className="flex gap-1.5">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-10 h-10 rounded-full text-[14px] font-bold transition-all active:scale-90 ${
                          currentPage === page
                            ? 'bg-sb-green text-white shadow-md'
                            : 'bg-white text-black-58 border border-gray-200 hover:border-sb-green hover:text-sb-green'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-full border border-gray-200 text-black-58 hover:bg-white hover:text-sb-accent hover:border-sb-accent disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-black-58 disabled:hover:border-gray-200 transition-all active:scale-90"
                    aria-label="Next page"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Sidebar Cart */}
            {cart.length > 0 && (
              <div className="hidden lg:block w-[380px] shrink-0">
                <div className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] sticky top-[120px] animate-slide-in-right overflow-hidden">
                  {/* Cart Header */}
                  <div className="bg-sb-house text-white px-6 py-5">
                    <div className="flex items-center gap-3">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                      <h3 className="text-[19px] font-semibold">Pesanan Kamu</h3>
                      <span className="ml-auto bg-white/20 text-[13px] font-bold px-2.5 py-0.5 rounded-full">
                        {totalItems} item
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    {/* Cart Items */}
                    <div className="space-y-4 mb-6 max-h-[320px] overflow-y-auto pr-1">
                      {cart.map(item => (
                        <div key={item.menu.id} className="flex gap-3 items-start">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-[15px] text-black-87 truncate">{item.menu.name}</p>
                            <p className="text-[13px] text-black-58 mt-0.5">
                              Rp {item.menu.price.toLocaleString('id-ID')} × {item.quantity}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 bg-sb-ceramic rounded-[50px] p-0.5 shrink-0">
                            <button
                              onClick={() => removeFromCart(item.menu.id)}
                              className="w-[26px] h-[26px] bg-white rounded-full text-black-87 font-bold shadow-sm text-[14px] flex items-center justify-center active:scale-95 transition-all"
                            >
                              −
                            </button>
                            <span className="text-[13px] font-bold w-4 text-center text-black-87">{item.quantity}</span>
                            <button
                              onClick={() => addToCart(item.menu)}
                              className="w-[26px] h-[26px] bg-white rounded-full text-black-87 font-bold shadow-sm text-[14px] flex items-center justify-center active:scale-95 transition-all"
                            >
                              +
                            </button>
                          </div>
                          <p className="text-[14px] font-semibold text-black-87 w-20 text-right shrink-0">
                            Rp {(item.menu.price * item.quantity).toLocaleString('id-ID')}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Total */}
                    <div className="border-t border-gray-200 pt-4 mb-6">
                      <div className="flex justify-between font-bold text-[19px] text-black-87">
                        <span>Total</span>
                        <span>Rp {totalAmount.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {/* Checkout */}
                    <button
                      onClick={handleOrder}
                      disabled={ordering}
                      className="w-full bg-sb-accent text-white font-semibold text-[16px] py-[14px] px-6 rounded-[50px] active:scale-95 transition-all disabled:opacity-50 hover:bg-[#00623e]"
                    >
                      {ordering ? 'Memproses...' : profile ? 'Checkout' : 'Sign in untuk Pesan'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Cart Sheet */}
      {showMobileCart && cart.length > 0 && (
        <div className="fixed inset-0 z-[60] lg:hidden" onClick={() => setShowMobileCart(false)}>
          <div className="absolute inset-0 bg-black/40 animate-fade-in" />
          <div
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[24px] animate-slide-up max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 rounded-full bg-gray-300" />
            </div>

            <div className="px-6 pb-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-[19px] font-semibold text-black-87">Pesanan Kamu</h3>
                <button onClick={() => setShowMobileCart(false)} className="text-black-58 p-1">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4 mb-6">
                {cart.map(item => (
                  <div key={item.menu.id} className="flex gap-3 items-start">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[15px] text-black-87 truncate">{item.menu.name}</p>
                      <p className="text-[13px] text-black-58 mt-0.5">
                        Rp {item.menu.price.toLocaleString('id-ID')} × {item.quantity} ={' '}
                        <span className="font-semibold text-black-87">Rp {(item.menu.price * item.quantity).toLocaleString('id-ID')}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-sb-ceramic rounded-[50px] p-0.5">
                      <button onClick={() => removeFromCart(item.menu.id)} className="w-[28px] h-[28px] bg-white rounded-full text-black-87 font-bold shadow-sm flex items-center justify-center active:scale-95">−</button>
                      <span className="text-[14px] font-bold w-4 text-center">{item.quantity}</span>
                      <button onClick={() => addToCart(item.menu)} className="w-[28px] h-[28px] bg-white rounded-full text-black-87 font-bold shadow-sm flex items-center justify-center active:scale-95">+</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex justify-between font-bold text-[19px] text-black-87">
                  <span>Total</span>
                  <span>Rp {totalAmount.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <button
                onClick={handleOrder}
                disabled={ordering}
                className="w-full bg-sb-accent text-white font-semibold text-[16px] py-[14px] rounded-[50px] active:scale-95 transition-all disabled:opacity-50"
              >
                {ordering ? 'Memproses...' : profile ? 'Checkout' : 'Sign in untuk Pesan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Frap Floating CTA — Mobile only */}
      {cart.length > 0 && (
        <button
          className="fixed bottom-6 right-6 w-[56px] h-[56px] rounded-full bg-sb-accent text-white shadow-[0_0_6px_rgba(0,0,0,0.24),0_8px_12px_rgba(0,0,0,0.14)] active:scale-95 active:shadow-[0_0_6px_rgba(0,0,0,0.24),0_8px_12px_rgba(0,0,0,0)] flex items-center justify-center transition-all z-50 lg:hidden"
          onClick={() => setShowMobileCart(true)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          {/* Badge */}
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-sb-house text-white text-[11px] font-bold rounded-full flex items-center justify-center">
            {totalItems}
          </span>
        </button>
      )}

      <Footer />
    </main>
  );
}
