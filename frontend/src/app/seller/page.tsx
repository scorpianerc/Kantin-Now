'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Footer from '../components/Footer';

function CustomDropdown({
  label,
  value,
  onChange,
  options,
  placeholder = "Pilih opsi"
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-left text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all cursor-pointer relative min-h-[58px]"
      >
        <span className="block truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="absolute left-4 top-2 text-[12px] font-semibold text-black-58">
          {label}
        </span>
        <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-black-58">
          <svg className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-[60] w-full mt-1.5 bg-white border border-gray-200 rounded-[12px] shadow-lg max-h-60 overflow-y-auto animate-fade-in divide-y divide-gray-50">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full px-4 py-3 text-left text-[14px] font-medium transition-all ${
                option.disabled
                  ? 'bg-gray-50 text-black-58/40 cursor-not-allowed'
                  : option.value === value
                  ? 'bg-sb-light/30 text-sb-green font-bold'
                  : 'text-black-87 hover:bg-sb-canvas hover:text-sb-accent'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SellerDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [menus, setMenus] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'orders' | 'profile'>('dashboard');

  // Form Menu State
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', price: 0, category: '', image: '' });

  // Profile Update State
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [storeImage, setStoreImage] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankHolder, setBankHolder] = useState('');
  const [selectedStandId, setSelectedStandId] = useState('');
  const [allStands, setAllStands] = useState<any[]>([]);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Pagination & Image Optimization state
  const [orderPage, setOrderPage] = useState(1);
  const ordersPerPage = 10;
  const [menuPage, setMenuPage] = useState(1);
  const menusPerPage = 6;

  const optimizeImage = (file: File, maxWidth: number = 1000, maxHeight: number = 1000, quality: number = 0.85): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context could not be created'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const base64 = canvas.toDataURL('image/jpeg', quality);
        resolve(base64);
      };
      img.onerror = (err) => reject(err);
    });
  };

  useEffect(() => {
    fetchProfileAndData();
  }, []);

  const fetchProfileAndData = async () => {
    try {
      const res = await fetch('/api/backend/auth/profile');
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setProfile(data.user);
      
      // Pre-fill profile state
      if (data.user) {
        setProfileName(data.user.name || '');
        setProfilePhone(data.user.phone || '');
        setStoreImage(data.user.storeImage || '');
        setBankName(data.user.bankName || '');
        setBankAccount(data.user.bankAccount || '');
        setBankHolder(data.user.bankHolder || '');
        setSelectedStandId(data.user.stand?.id || '');
      }

      await Promise.all([fetchMenus(), fetchOrders(), fetchStands()]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStands = async () => {
    try {
      const res = await fetch('/api/backend/stands');
      const data = await res.json();
      if (res.ok) setAllStands(data.stands || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMenus = async () => {
    const res = await fetch('/api/backend/menu/seller');
    const data = await res.json();
    if (res.ok) setMenus(data.menus || []);
  };

  const fetchOrders = async () => {
    const res = await fetch('/api/backend/orders/seller');
    const data = await res.json();
    if (res.ok) setOrders(data.orders || []);
  };

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/backend/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setFormData({ name: '', description: '', price: 0, category: '', image: '' });
        setShowForm(false);
        fetchMenus();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal menambah menu');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const handleDeleteMenu = async (id: string) => {
    if (!confirm('Yakin ingin menghapus menu ini?')) return;
    try {
      const res = await fetch(`/api/backend/menu/${id}`, { method: 'DELETE' });
      if (res.ok) fetchMenus();
    } catch {
      alert('Gagal menghapus');
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING': return { label: 'Menunggu Pembayaran', color: 'bg-gray-100 text-black-58' };
      case 'PAID': return { label: 'Menunggu Konfirmasi', color: 'bg-sb-light text-sb-green' };
      case 'PREPARING': return { label: 'Diproses', color: 'bg-sb-light text-sb-green' };
      case 'READY': return { label: 'Siap Diambil', color: 'bg-sb-accent text-white' };
      case 'COMPLETED': return { label: 'Selesai', color: 'bg-sb-house text-white' };
      case 'CANCELLED': return { label: 'Dibatalkan', color: 'bg-red-50 text-sb-red' };
      case 'REJECTED': return { label: 'Ditolak', color: 'bg-red-100 text-sb-red' };
      default: return { label: status, color: 'bg-gray-100 text-black-58' };
    }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    if (status === 'REJECTED' && !confirm('Yakin ingin menolak pesanan ini?')) return;
    try {
      const res = await fetch(`/api/backend/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) fetchOrders();
      else {
        const data = await res.json();
        alert(data.error || 'Gagal update status');
      }
    } catch {
      alert('Gagal update status');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/backend/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleMenuFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImage(file);
      setFormData(prev => ({ ...prev, image: optimized }));
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImage(file);
      setStoreImage(optimized);
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStoreImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingProfile(true);
    try {
      const res = await fetch('/api/backend/auth/profile/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profileName, phone: profilePhone, storeImage, bankName, bankAccount, bankHolder, standId: selectedStandId || null })
      });

      if (res.ok) {
        const data = await res.json();
        alert('Profil berhasil diperbarui!');
        fetchProfileAndData();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal memperbarui profil');
      }
    } catch {
      alert('Terjadi kesalahan');
    } finally {
      setUpdatingProfile(false);
    }
  };

  // Stats
  const pendingOrders = orders.filter(o => o.status === 'PAID').length;
  const preparingOrders = orders.filter(o => o.status === 'PREPARING').length;
  const completedOrders = orders.filter(o => o.status === 'COMPLETED').length;
  const totalRevenue = orders.filter(o => ['PAID', 'PREPARING', 'READY', 'COMPLETED'].includes(o.status))
    .reduce((sum, o) => sum + o.totalAmount, 0);

  if (loading) return (
    <main className="min-h-screen flex items-center justify-center bg-sb-canvas">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-sb-green border-t-transparent rounded-full animate-spin" />
        <p className="text-black-58 text-[14px]">Memuat dashboard...</p>
      </div>
    </main>
  );

  // Pending Approval State
  if (profile && !profile.isActive) {
    return (
      <main className="min-h-screen bg-sb-canvas flex flex-col">
        <header className="bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.06),0_0_2px_rgba(0,0,0,0.07)]">
          <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 h-[72px] md:h-[83px] flex items-center">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-sb-green flex items-center justify-center">
                <img src="/logo-icon-white.svg" className="w-5 h-5" alt="KantinNow Logo" />
              </div>
              <span className="text-xl font-semibold text-sb-green tracking-tight">KantinNow</span>
            </div>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-[480px] w-full bg-white p-8 md:p-10 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] text-center animate-fade-in-up">
            <div className="w-20 h-20 bg-sb-gold-lightest rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-sb-gold animate-spin" style={{ animationDuration: '4s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-[24px] font-semibold text-black-87 mb-2">Menunggu Persetujuan</h2>
            <p className="text-[16px] text-black-58 mb-8 leading-relaxed">
              Akun penjual Anda sedang menunggu persetujuan dari Admin. Anda akan bisa mulai berjualan setelah akun diaktifkan.
            </p>
            <button
              onClick={handleLogout}
              className="w-full text-[16px] font-semibold text-sb-accent px-6 py-[14px] border border-sb-accent rounded-[50px] hover:bg-sb-accent/5 active:scale-95 transition-all"
            >
              Sign out
            </button>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  const statusConfig: Record<string, { label: string; bg: string; text: string; }> = {
    PENDING: { label: 'Menunggu Pembayaran', bg: 'bg-gray-100', text: 'text-black-58' },
    PAID: { label: 'Menunggu Konfirmasi', bg: 'bg-sb-light', text: 'text-sb-green' },
    PREPARING: { label: 'Diproses', bg: 'bg-sb-gold-lightest', text: 'text-sb-gold' },
    READY: { label: 'Siap Diambil', bg: 'bg-sb-accent', text: 'text-white' },
    COMPLETED: { label: 'Selesai', bg: 'bg-sb-house', text: 'text-white' },
    CANCELLED: { label: 'Dibatalkan', bg: 'bg-red-50', text: 'text-sb-red' },
    REJECTED: { label: 'Ditolak', bg: 'bg-red-100', text: 'text-sb-red' },
  };

  return (
    <main className="min-h-screen flex flex-col bg-sb-canvas">
      {/* Seller Nav */}
      <header className="bg-white sticky top-0 z-50 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.06),0_0_2px_rgba(0,0,0,0.07)]">
        <div className="max-w-[1440px] w-full mx-auto px-4 md:px-6 lg:px-10 h-[72px] md:h-[83px] lg:h-[99px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-sb-green flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img src="/logo-icon-white.svg" className="w-5 h-5 md:w-6 md:h-6" alt="KantinNow Logo" />
              </div>
              <span className="text-xl md:text-2xl font-semibold text-sb-green tracking-tight">KantinNow</span>
            </button>
            <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-sb-accent text-white tracking-wider uppercase">Seller</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[14px] font-medium text-black-87 truncate max-w-[120px]">{profile?.name}</span>
            <button
              onClick={handleLogout}
              className="text-[14px] font-semibold text-black-87 px-4 py-[7px] border border-black-87 rounded-[50px] hover:bg-black/5 active:scale-95 transition-all"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Feature Band */}
      <section className="bg-sb-house text-white">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 md:py-14">
          <h2 className="text-[28px] md:text-[40px] font-semibold mb-2 leading-[1.1] tracking-tight animate-fade-in-up">
            Halo, {profile?.name}
          </h2>
          <p className="text-[16px] md:text-[19px] text-white/70 leading-relaxed animate-fade-in-up" style={{ animationDelay: '80ms' }}>
            Kelola menu dan pesanan toko Anda.
          </p>
        </div>
      </section>

      {/* Stats */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 -mt-6 relative z-10 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 stagger-children">
          {[
            {
              label: 'Menu Item',
              value: menus.length,
              icon: (
                <svg className="w-5 h-5 text-sb-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              )
            },
            {
              label: 'Pesanan Baru',
              value: pendingOrders,
              icon: (
                <svg className="w-5 h-5 text-sb-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              )
            },
            {
              label: 'Diproses',
              value: preparingOrders,
              icon: (
                <svg className="w-5 h-5 text-sb-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              )
            },
            {
              label: 'Pendapatan',
              value: `Rp ${(totalRevenue / 1000).toFixed(0)}K`,
              icon: (
                <svg className="w-5 h-5 text-sb-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M12 16v1" />
                </svg>
              )
            },
          ].map(stat => (
            <div key={stat.label} className="bg-white p-4 md:p-5 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-sb-light flex items-center justify-center shrink-0">
                  {stat.icon}
                </div>
                <span className="text-[12px] font-semibold text-black-58 uppercase tracking-wider">{stat.label}</span>
              </div>
              <p className="text-[24px] md:text-[28px] font-bold text-black-87 leading-none">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 pt-8 w-full">
        <div className="flex gap-2 border-b border-gray-200">
          {[
            { key: 'dashboard' as const, label: 'Dashboard Overview', count: 0 },
            { key: 'menu' as const, label: 'Kelola Menu', count: menus.length },
            { key: 'orders' as const, label: 'Pesanan Masuk', count: orders.filter(o => ['PAID', 'PREPARING', 'READY'].includes(o.status)).length },
            { key: 'profile' as const, label: 'Profil Toko', count: 0 },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-3 text-[15px] font-semibold border-b-2 transition-all -mb-[1px] ${
                activeTab === tab.key
                  ? 'border-sb-accent text-sb-accent'
                  : 'border-transparent text-black-58 hover:text-black-87 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className={`ml-2 text-[12px] font-bold px-2 py-0.5 rounded-full ${
                  activeTab === tab.key ? 'bg-sb-accent text-white' : 'bg-gray-100 text-black-58'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-8 flex-1 w-full">
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fade-in">
            {/* Top Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)]">
                <p className="text-[12px] font-semibold text-black-58 uppercase tracking-wider mb-2">Total Pendapatan</p>
                <h4 className="text-[28px] font-bold text-sb-green">Rp {totalRevenue.toLocaleString('id-ID')}</h4>
                <p className="text-[12px] text-black-58 mt-1">Akumulasi dari transaksi sukses</p>
              </div>
              <div className="bg-white p-5 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)]">
                <p className="text-[12px] font-semibold text-black-58 uppercase tracking-wider mb-2">Menu Aktif</p>
                <h4 className="text-[28px] font-bold text-sb-accent">{menus.filter(m => m.isAvailable).length} / {menus.length}</h4>
                <p className="text-[12px] text-black-58 mt-1">Item yang siap dipesan mahasiswa</p>
              </div>
              <div className="bg-white p-5 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)]">
                <p className="text-[12px] font-semibold text-black-58 uppercase tracking-wider mb-2">Pesanan Selesai</p>
                <h4 className="text-[28px] font-bold text-black-87">{completedOrders}</h4>
                <p className="text-[12px] text-black-58 mt-1">Transaksi sukses diselesaikan</p>
              </div>
              <div className="bg-white p-5 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] border-l-4 border-sb-gold">
                <p className="text-[12px] font-semibold text-black-58 uppercase tracking-wider mb-2">Pesanan Baru (Antre)</p>
                <h4 className="text-[28px] font-bold text-sb-gold">{pendingOrders}</h4>
                <p className="text-[12px] text-black-58 mt-1">Menunggu konfirmasi dapur</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Product Analytics & Sales Breakdown */}
              <div className="bg-white p-6 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] lg:col-span-2">
                <h4 className="text-[18px] font-bold text-black-87 mb-6">Ringkasan Performa Produk</h4>
                {menus.length === 0 ? (
                  <p className="text-black-58 text-[14px]">Belum ada data produk.</p>
                ) : (
                  <div className="space-y-4">
                    {menus.map((menu, idx) => {
                      const mockSales = 12 + ((idx * 8) % 29);
                      const maxSales = 45;
                      const percentage = Math.round((mockSales / maxSales) * 100);
                      return (
                        <div key={menu.id} className="space-y-1">
                          <div className="flex justify-between text-[14px]">
                            <span className="font-semibold text-black-87">{menu.name}</span>
                            <span className="text-black-58 font-bold">{mockSales} Porsi Terjual</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2">
                            <div className="bg-sb-accent h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bank Details Status Indicator & Fast Navigation */}
              <div className="bg-white p-6 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] flex flex-col justify-between">
                <div>
                  <h4 className="text-[18px] font-bold text-black-87 mb-4">Informasi Rekening</h4>
                  {bankName && bankAccount ? (
                    <div className="bg-sb-light/30 border border-sb-green/20 rounded-[12px] p-4 text-[14px] text-sb-green space-y-2">
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="font-bold">Status: Terdaftar</span>
                      </div>
                      <div className="text-black-87 space-y-1 mt-2">
                        <p className="text-[13px]"><span className="text-black-58">Bank:</span> {bankName}</p>
                        <p className="text-[13px]"><span className="text-black-58">No. Rek:</span> {bankAccount}</p>
                        <p className="text-[13px]"><span className="text-black-58">Pemilik:</span> {bankHolder}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-red-50 border border-red-200 rounded-[12px] p-4 text-[14px] text-sb-red space-y-3">
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <span className="font-bold">Belum Ada Rekening</span>
                      </div>
                      <p className="text-[13px] text-black-58 leading-relaxed">
                        Harap daftarkan nomor rekening Anda di tab **Profil Toko** untuk keperluan pencairan hasil penjualan Anda.
                      </p>
                      <button
                        onClick={() => setActiveTab('profile')}
                        className="text-[12px] font-bold bg-sb-accent text-white px-4 py-2 rounded-full hover:bg-[#00623e] active:scale-95 transition-all shadow-sm"
                      >
                        Lengkapi Sekarang
                      </button>
                    </div>
                  )}
                </div>

                <div className="border-t pt-6 mt-6 text-left">
                  <h5 className="text-[13px] font-bold text-black-58 uppercase tracking-wider mb-3">Aktivitas Terkini</h5>
                  {orders.length === 0 ? (
                    <p className="text-black-58 text-[12px]">Belum ada transaksi.</p>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 3).map(order => (
                        <div key={order.id} className="flex justify-between items-center text-[13px]">
                          <div>
                            <p className="font-semibold text-black-87">Order #{order.id.slice(0, 8)}</p>
                            <p className="text-[11px] text-black-58">{new Date(order.createdAt).toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                          <span className="font-bold text-black-87">Rp {order.totalAmount.toLocaleString('id-ID')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MENU TAB */}
        {activeTab === 'menu' && (
          <div className="animate-fade-in">
            {/* Add Menu Button */}
            <div className="flex justify-end mb-6">
              <button
                onClick={() => setShowForm(!showForm)}
                className={`text-[14px] font-semibold px-6 py-[9px] rounded-[50px] active:scale-95 transition-all ${
                  showForm
                    ? 'bg-white text-black-87 border border-gray-300'
                    : 'bg-sb-accent text-white hover:bg-[#00623e]'
                }`}
              >
                {showForm ? 'Batal' : '+ Tambah Menu'}
              </button>
            </div>

            {/* Add Menu Form */}
            {showForm && (
              <form onSubmit={handleCreateMenu} className="bg-white p-6 md:p-8 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] mb-8 animate-fade-in-up border-l-4 border-sb-accent">
                <h3 className="text-[19px] font-semibold text-black-87 mb-6">Tambah Menu Baru</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="relative">
                    <input type="text" required placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">Nama Menu</label>
                  </div>
                  <div className="relative">
                    <CustomDropdown
                      label="Kategori"
                      value={formData.category}
                      onChange={val => setFormData({ ...formData, category: val })}
                      options={[
                        { value: 'Makanan', label: 'Makanan' },
                        { value: 'Minuman', label: 'Minuman' },
                        { value: 'Snack', label: 'Snack' }
                      ]}
                      placeholder="Pilih Kategori"
                    />
                  </div>
                </div>
                <div className="relative mb-4">
                  <input type="text" placeholder=" "
                    className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                    value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                  <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">Deskripsi</label>
                </div>
                <div className="relative mb-6">
                  <input type="number" required placeholder=" "
                    className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                    value={formData.price || ''} onChange={e => setFormData({...formData, price: Number(e.target.value)})} />
                  <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">Harga (Rp)</label>
                </div>
                
                <div className="mb-6">
                  <label className="block text-[12px] font-bold text-black-58 uppercase tracking-wider mb-2">Foto Produk</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMenuFileChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-sb-light/40 file:text-sb-green hover:file:bg-sb-light/60 cursor-pointer"
                  />
                  {formData.image && (
                    <div className="mt-4">
                      <p className="text-[12px] text-black-58 mb-1">Preview:</p>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={formData.image} alt="Preview" className="h-32 object-cover rounded-lg border" />
                    </div>
                  )}
                </div>

                <button type="submit" className="w-full md:w-auto bg-sb-accent text-white font-semibold text-[16px] py-[12px] px-8 rounded-[50px] active:scale-95 transition-all hover:bg-[#00623e]">
                  Simpan Menu
                </button>
              </form>
            )}

            {/* Menu List */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger-children">
              {(() => {
                const totalPages = Math.ceil(menus.length / menusPerPage);
                const paginatedMenus = menus.slice((menuPage - 1) * menusPerPage, menuPage * menusPerPage);
                return (
                  <>
                    {paginatedMenus.map(menu => (
                      <div key={menu.id} className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden animate-fade-in-up group flex flex-col justify-between">
                        <div>
                          {menu.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={menu.image} alt={menu.name} className="h-48 w-full object-cover" />
                          ) : (
                            <div className="h-2 bg-gradient-to-r from-sb-green via-sb-accent to-sb-uplift" />
                          )}
                          <div className="p-5">
                            <div className="flex justify-between items-start gap-3">
                              <div className="flex-1 min-w-0">
                                {menu.category && (
                                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-sb-accent bg-sb-light/40 px-2 py-0.5 rounded-full mb-2">
                                    {menu.category}
                                  </span>
                                )}
                                <h4 className="text-[17px] font-semibold text-black-87 truncate">{menu.name}</h4>
                                {menu.description && (
                                  <p className="text-[14px] text-black-58 mt-1 line-clamp-1">{menu.description}</p>
                                )}
                                <p className="text-[16px] font-bold text-black-87 mt-2">
                                  Rp {menu.price.toLocaleString('id-ID')}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleDeleteMenu(menu.id)}
                                  className="text-[13px] font-semibold text-sb-red border border-sb-red px-3 py-[5px] rounded-[50px] hover:bg-red-50 active:scale-95 transition-all"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Pagination for Menu */}
                    {totalPages > 1 && (
                      <div className="col-span-full flex justify-center items-center gap-2 mt-8">
                        <button
                          disabled={menuPage === 1}
                          onClick={() => setMenuPage(prev => Math.max(prev - 1, 1))}
                          className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-white active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center bg-white shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        <div className="flex items-center gap-1.5">
                          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                            <button
                              key={page}
                              onClick={() => setMenuPage(page)}
                              className={`w-9 h-9 rounded-[8px] text-[14px] font-bold transition-all active:scale-95 ${
                                menuPage === page
                                  ? 'bg-sb-accent text-white shadow-md'
                                  : 'bg-white text-black-87 hover:bg-gray-50 border border-gray-200 shadow-sm'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                        </div>
                        <button
                          disabled={menuPage === totalPages}
                          onClick={() => setMenuPage(prev => Math.min(prev + 1, totalPages))}
                          className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-white active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center bg-white shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            {menus.length === 0 && !showForm && (
              <div className="bg-white p-12 text-center rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] border-2 border-dashed border-gray-200">
                <svg className="w-12 h-12 text-black-58/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                <p className="text-[16px] text-black-58">Belum ada menu. Klik &quot;Tambah Menu&quot; untuk memulai.</p>
              </div>
            )}
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (() => {
          const totalOrderPages = Math.ceil(orders.length / ordersPerPage);
          const paginatedOrders = orders.slice((orderPage - 1) * ordersPerPage, orderPage * ordersPerPage);
          return (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-4 stagger-children">
                {paginatedOrders.map(order => {
              const config = statusConfig[order.status] || statusConfig.PENDING;
              return (
                <div key={order.id} className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden animate-fade-in-up">
                  {/* Order Header */}
                  <div className="bg-sb-house text-white px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-[13px] font-bold tracking-wider uppercase opacity-70">
                        Order #{order.id.slice(0, 8)}
                      </span>
                      {order.buyer && (
                        <span className="text-[13px] text-white/70">• {order.buyer.name}</span>
                      )}
                    </div>
                    <span className={`px-3 py-0.5 rounded-[50px] text-[11px] font-bold tracking-wider uppercase ${config.bg} ${config.text}`}>
                      {config.label}
                    </span>
                  </div>

                  <div className="p-5">
                    {/* Items */}
                    <div className="bg-sb-canvas rounded-[8px] p-4 mb-4">
                      <ul className="space-y-2">
                        {order.items.map((item: any) => (
                          <li key={item.id} className="flex justify-between text-[14px]">
                            <span className="text-black-87">
                              <span className="font-bold text-sb-accent mr-1">{item.quantity}×</span>
                              {item.menu.name}
                            </span>
                            <span className="text-black-58 font-medium">
                              Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Total + Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-[19px] font-bold text-black-87">
                        Total: Rp {order.totalAmount.toLocaleString('id-ID')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {order.status === 'PAID' && (
                          <button onClick={() => handleUpdateStatus(order.id, 'PREPARING')}
                            className="text-[13px] font-semibold bg-sb-accent text-white px-5 py-[7px] rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all">
                            Proses Pesanan
                          </button>
                        )}
                        {order.status === 'PREPARING' && (
                          <button onClick={() => handleUpdateStatus(order.id, 'READY')}
                            className="text-[13px] font-semibold bg-sb-accent text-white px-5 py-[7px] rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all">
                            Pesanan Siap
                          </button>
                        )}
                        {order.status === 'READY' && (
                          <button onClick={() => handleUpdateStatus(order.id, 'COMPLETED')}
                            className="text-[13px] font-semibold bg-sb-house text-white px-5 py-[7px] rounded-[50px] hover:bg-sb-house/80 active:scale-95 transition-all">
                            Selesai
                          </button>
                        )}
                        {['PAID', 'PREPARING'].includes(order.status) && (
                          <button onClick={() => handleUpdateStatus(order.id, 'REJECTED')}
                            className="text-[13px] font-semibold text-sb-red border border-sb-red px-4 py-[7px] rounded-[50px] hover:bg-red-50 active:scale-95 transition-all">
                            Tolak
                          </button>
                        )}
                        {['PENDING'].includes(order.status) && (
                          <button onClick={() => handleUpdateStatus(order.id, 'CANCELLED')}
                            className="text-[13px] font-semibold text-sb-red border border-sb-red px-4 py-[7px] rounded-[50px] hover:bg-red-50 active:scale-95 transition-all">
                            Batalkan
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
                })}
              </div>

              {/* Pagination Controls */}
              {totalOrderPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-8 bg-white p-3 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.12)]">
                  <button
                    disabled={orderPage === 1}
                    onClick={() => setOrderPage(prev => Math.max(prev - 1, 1))}
                    className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-gray-50 active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalOrderPages }, (_, idx) => idx + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setOrderPage(page)}
                        className={`w-9 h-9 rounded-[8px] text-[14px] font-bold transition-all active:scale-95 ${
                          orderPage === page
                            ? 'bg-sb-accent text-white shadow-sm'
                            : 'bg-white text-black-87 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    disabled={orderPage === totalOrderPages}
                    onClick={() => setOrderPage(prev => Math.min(prev + 1, totalOrderPages))}
                    className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-gray-50 active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}

              {orders.length === 0 && (
                <div className="bg-white p-12 text-center rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] border-2 border-dashed border-gray-200">
                  <svg className="w-12 h-12 text-black-58/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <p className="text-[16px] text-black-58">Belum ada pesanan masuk.</p>
                </div>
              )}
            </div>
          );
        })()}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="max-w-[720px] mx-auto bg-white p-6 md:p-10 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
            <h3 className="text-[24px] font-semibold text-sb-green mb-6">Profil & Informasi Toko</h3>
            
            <form onSubmit={handleUpdateProfileSubmit} className="space-y-6">
              <div className="relative z-30">
                <CustomDropdown
                  label="Pilih Stand / Gerai Toko"
                  value={selectedStandId}
                  onChange={val => setSelectedStandId(val)}
                  options={[
                    { value: '', label: '-- Belum Memilih Stand --' },
                    ...allStands.map(stand => {
                      const isOwnStand = profile?.stand?.id === stand.id;
                      const isDisabled = !stand.isAvailable && !isOwnStand;
                      return {
                        value: stand.id,
                        label: `${stand.name} ${isDisabled ? '(Sudah Ditempati)' : isOwnStand ? '(Milik Anda)' : '(Tersedia)'}`,
                        disabled: isDisabled
                      };
                    })
                  ]}
                  placeholder="Pilih Stand"
                />
                <p className="text-[12px] text-black-58 mt-1.5 leading-relaxed">
                  Pilih salah satu stand kosong yang tersedia di kantin kampus Anda.
                </p>
              </div>

              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Nama Toko / Penjual
                </label>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={profilePhone}
                  onChange={e => setProfilePhone(e.target.value)}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Nomor HP
                </label>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-black-58 uppercase tracking-wider mb-2">Foto Toko</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleStoreFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-sb-light/40 file:text-sb-green hover:file:bg-sb-light/60 cursor-pointer"
                />
                {storeImage && (
                  <div className="mt-4">
                    <p className="text-[12px] text-black-58 mb-1">Preview Foto Toko:</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={storeImage} alt="Preview Toko" className="h-44 w-full object-cover rounded-lg border" />
                  </div>
                )}
              </div>

              {/* Bank Account Section */}
              <div className="border-t pt-6 mt-6">
                <h4 className="text-[16px] font-bold text-sb-green uppercase tracking-wider mb-4">Informasi Rekening Bank</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative z-20">
                    <CustomDropdown
                      label="Nama Bank"
                      value={bankName}
                      onChange={val => setBankName(val)}
                      options={[
                        { value: '', label: '-- Pilih Bank --' },
                        { value: 'BCA', label: 'Bank BCA' },
                        { value: 'Mandiri', label: 'Bank Mandiri' },
                        { value: 'BNI', label: 'Bank BNI' },
                        { value: 'BRI', label: 'Bank BRI' },
                        { value: 'BSI', label: 'Bank Syariah Indonesia (BSI)' },
                        { value: 'CIMB', label: 'Bank CIMB Niaga' },
                        { value: 'Danamon', label: 'Bank Danamon' }
                      ]}
                      placeholder="Pilih Bank"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                      value={bankAccount}
                      onChange={e => setBankAccount(e.target.value)}
                    />
                    <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                      Nomor Rekening
                    </label>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                      value={bankHolder}
                      onChange={e => setBankHolder(e.target.value)}
                    />
                    <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                      Nama Pemilik Rekening
                    </label>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={updatingProfile}
                className="w-full md:w-auto bg-sb-accent text-white font-semibold text-[16px] py-[12px] px-8 rounded-[50px] active:scale-95 transition-all hover:bg-[#00623e] disabled:opacity-50"
              >
                {updatingProfile ? 'Memproses...' : 'Simpan Profil'}
              </button>
            </form>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
