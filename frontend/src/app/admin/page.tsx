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

export default function AdminDashboard() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [stands, setStands] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'stands' | 'orders'>('users');

  // Stand Form State
  const [showStandForm, setShowStandForm] = useState(false);
  const [editingStandId, setEditingStandId] = useState<string | null>(null);
  const [standFormData, setStandFormData] = useState({ name: '', description: '', image: '' });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;
  const standsPerPage = 6;
  const ordersPerPage = 10;

  // Filter states
  const [filterRole, setFilterRole] = useState<'Semua' | 'PENJUAL' | 'USER' | 'ADMIN'>('Semua');
  const [filterApproval, setFilterApproval] = useState<'Semua' | 'Aktif' | 'Pending'>('Semua');
  const [filterBank, setFilterBank] = useState<'Semua' | 'Ada' | 'Belum'>('Semua');

  // Change Stand Modal State
  const [isStandModalOpen, setIsStandModalOpen] = useState(false);
  const [selectedUserForStand, setSelectedUserForStand] = useState<any>(null);
  const [selectedStandIdForUser, setSelectedStandIdForUser] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchStands();
    fetchOrders();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, filterRole, filterApproval, filterBank]);

  const fetchStands = async () => {
    try {
      const res = await fetch('/api/backend/stands');
      const data = await res.json();
      if (res.ok) setStands(data.stands || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/backend/admin/orders');
      const data = await res.json();
      if (res.ok) setOrders(data.orders || []);
    } catch (err) {
      console.error('Error fetching system orders:', err);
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

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    if (status === 'REJECTED' && !confirm('Yakin ingin menolak pesanan ini?')) return;
    try {
      const res = await fetch(`/api/backend/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchOrders();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal mengubah status');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const calculateSellerRevenue = (sellerId: string) => {
    const successStatuses = ['PAID', 'PREPARING', 'READY', 'COMPLETED'];
    return orders
      .filter(order => order.sellerId === sellerId && successStatuses.includes(order.status))
      .reduce((sum, order) => sum + (order.totalAmount || 0), 0);
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/backend/auth/users');
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/backend/auth/users/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isActive: !currentStatus })
      });
      
      if (res.ok) {
        fetchUsers();
        fetchStands(); // Reload stands in case availability status changed
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal mengubah status');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setStandFormData(prev => ({ ...prev, image: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateOrUpdateStand = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = editingStandId ? `/api/backend/stands/${editingStandId}` : '/api/backend/stands';
      const method = editingStandId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(standFormData)
      });

      if (res.ok) {
        setStandFormData({ name: '', description: '', image: '' });
        setShowStandForm(false);
        setEditingStandId(null);
        fetchStands();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal menyimpan stand');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const handleEditStand = (stand: any) => {
    setEditingStandId(stand.id);
    setStandFormData({
      name: stand.name,
      description: stand.description || '',
      image: stand.image || ''
    });
    setShowStandForm(true);
  };

  const handleDeleteStand = async (id: string) => {
    if (!confirm('Yakin ingin menghapus stand ini?')) return;
    try {
      const res = await fetch(`/api/backend/stands/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchStands();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal menghapus stand');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const handleUpdateUserStand = async () => {
    if (!selectedUserForStand) return;
    try {
      const res = await fetch(`/api/backend/admin/users/${selectedUserForStand.id}/stand`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ standId: selectedStandIdForUser || null })
      });

      if (res.ok) {
        alert('Stand penjual berhasil diperbarui!');
        setIsStandModalOpen(false);
        fetchUsers();
        fetchStands();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal memperbarui stand');
      }
    } catch {
      alert('Terjadi kesalahan');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/backend/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  // Stats
  const totalUsers = users.length;
  const pendingSellers = users.filter(u => u.role === 'PENJUAL' && !u.isActive).length;
  const activeSellers = users.filter(u => u.role === 'PENJUAL' && u.isActive).length;
  const totalBuyers = users.filter(u => u.role === 'USER').length;

  if (loading) return (
    <main className="min-h-screen flex items-center justify-center bg-sb-canvas">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-sb-green border-t-transparent rounded-full animate-spin" />
        <p className="text-black-58 text-[14px]">Memuat dashboard...</p>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen flex flex-col bg-sb-canvas">
      {/* Admin Nav */}
      <header className="bg-white sticky top-0 z-50 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.06),0_0_2px_rgba(0,0,0,0.07)]">
        <div className="max-w-[1440px] w-full mx-auto px-4 md:px-6 lg:px-10 h-[72px] md:h-[83px] lg:h-[99px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-sb-green flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img src="/logo-icon-white.svg" className="w-5 h-5 md:w-6 md:h-6" alt="KantinNow Logo" />
              </div>
              <span className="text-xl md:text-2xl font-semibold text-sb-green tracking-tight">KantinNow</span>
            </button>
            <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-sb-house text-white tracking-wider uppercase">Admin</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-[14px] font-semibold text-black-87 px-4 py-[7px] border border-black-87 rounded-[50px] hover:bg-black/5 active:scale-95 transition-all"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Feature Band */}
      <section className="bg-sb-house text-white">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-12 md:py-16">
          <h2 className="text-[32px] md:text-[45px] font-semibold mb-3 leading-[1.1] tracking-tight animate-fade-in-up">
            Admin Dashboard
          </h2>
          <p className="text-[16px] md:text-[19px] text-white/70 max-w-2xl leading-relaxed animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            Kelola pengguna dan pantau aktivitas platform KantinNow.
          </p>
        </div>
      </section>

      {/* Stats Cards */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 -mt-8 relative z-10 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
          {[
            {
              label: 'Total User',
              value: totalUsers,
              color: 'bg-sb-green',
              icon: (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              )
            },
            {
              label: 'Menunggu Approval',
              value: pendingSellers,
              color: 'bg-sb-gold',
              icon: (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )
            },
            {
              label: 'Penjual Aktif',
              value: activeSellers,
              color: 'bg-sb-accent',
              icon: (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              )
            },
            {
              label: 'Mahasiswa',
              value: totalBuyers,
              color: 'bg-sb-uplift',
              icon: (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                </svg>
              )
            },
          ].map(stat => (
            <div key={stat.label} className="bg-white p-5 md:p-6 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-full ${stat.color} flex items-center justify-center`}>
                  {stat.icon}
                </div>
                <span className="text-[13px] font-semibold text-black-58 uppercase tracking-wider">{stat.label}</span>
              </div>
              <p className="text-[32px] font-bold text-black-87 leading-none">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 pt-10 w-full">
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-5 py-3 text-[15px] font-semibold border-b-2 transition-all -mb-[1px] ${
              activeTab === 'users'
                ? 'border-sb-accent text-sb-accent'
                : 'border-transparent text-black-58 hover:text-black-87 hover:border-gray-300'
            }`}
          >
            Daftar Pengguna
          </button>
          <button
            onClick={() => setActiveTab('stands')}
            className={`px-5 py-3 text-[15px] font-semibold border-b-2 transition-all -mb-[1px] ${
              activeTab === 'stands'
                ? 'border-sb-accent text-sb-accent'
                : 'border-transparent text-black-58 hover:text-black-87 hover:border-gray-300'
            }`}
          >
            Manajemen Stand
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-5 py-3 text-[15px] font-semibold border-b-2 transition-all -mb-[1px] ${
              activeTab === 'orders'
                ? 'border-sb-accent text-sb-accent'
                : 'border-transparent text-black-58 hover:text-black-87 hover:border-gray-300'
            }`}
          >
            Daftar Pesanan
          </button>
        </div>
      </div>

      {/* User Table */}
      {activeTab === 'users' && (
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 flex-1 w-full animate-fade-in">
        <h3 className="text-[24px] font-semibold text-sb-green mb-6">Daftar Pengguna</h3>
        
        {/* Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 relative z-30">
          <div>
            <CustomDropdown
              label="Filter Role"
              value={filterRole}
              onChange={val => setFilterRole(val as any)}
              options={[
                { value: 'Semua', label: 'Semua Role' },
                { value: 'USER', label: 'Mahasiswa (User)' },
                { value: 'PENJUAL', label: 'Penjual' },
                { value: 'ADMIN', label: 'Admin' }
              ]}
              placeholder="Pilih Role"
            />
          </div>

          <div>
            <CustomDropdown
              label="Filter Approval"
              value={filterApproval}
              onChange={val => setFilterApproval(val as any)}
              options={[
                { value: 'Semua', label: 'Semua Status' },
                { value: 'Aktif', label: 'Aktif' },
                { value: 'Pending', label: 'Pending Approval' }
              ]}
              placeholder="Pilih Status"
            />
          </div>

          <div>
            <CustomDropdown
              label="Filter Rekening Bank"
              value={filterBank}
              onChange={val => setFilterBank(val as any)}
              options={[
                { value: 'Semua', label: 'Semua Rekening' },
                { value: 'Ada', label: 'Rekening Terdaftar' },
                { value: 'Belum', label: 'Belum Ada Rekening' }
              ]}
              placeholder="Pilih Rekening"
            />
          </div>
        </div>

        <div className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sb-ceramic border-b border-gray-200">
                  <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Nama</th>
                  <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider hidden sm:table-cell">Email</th>
                  <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Role</th>
                  <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Status</th>
                  <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(() => {
                  const filteredUsers = users.filter(user => {
                    const matchesRole = filterRole === 'Semua' || user.role === filterRole;
                    const matchesApproval = filterApproval === 'Semua' || 
                      (filterApproval === 'Aktif' ? user.isActive : !user.isActive);
                    const hasBank = !!(user.bankName && user.bankAccount);
                    const matchesBank = filterBank === 'Semua' || 
                      (filterBank === 'Ada' ? hasBank : !hasBank);
                    return matchesRole && matchesApproval && matchesBank;
                  });

                  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
                  const paginatedUsers = filteredUsers.slice((currentPage - 1) * usersPerPage, currentPage * usersPerPage);
                  return (
                    <>
                      {paginatedUsers.map((user, i) => (
                        <tr key={user.id} className="hover:bg-sb-canvas/50 transition-colors animate-fade-in-up" style={{ animationDelay: `${i * 40}ms` }}>
                          <td className="p-4 md:p-6">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-sb-house text-white flex items-center justify-center text-[14px] font-bold shrink-0">
                                {user.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-[15px] font-semibold text-black-87 truncate">{user.name}</p>
                                {user.role === 'PENJUAL' && (
                                  <div className="flex flex-col gap-1.5 mt-1.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-[12px] font-semibold text-sb-accent px-2 py-0.5 rounded-full bg-sb-light/40">
                                        {user.stand ? `Stand: ${user.stand.name}` : 'Belum Ada Stand'}
                                      </span>
                                      <button
                                        onClick={() => {
                                          setSelectedUserForStand(user);
                                          setSelectedStandIdForUser(user.standId || '');
                                          setIsStandModalOpen(true);
                                        }}
                                        className="text-[11px] font-bold text-sb-green hover:underline flex items-center gap-0.5 cursor-pointer"
                                      >
                                        <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                        </svg>
                                        Ubah
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-1 text-[12px] text-sb-gold font-bold">
                                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      <span>Pendapatan: Rp {calculateSellerRevenue(user.id).toLocaleString('id-ID')}</span>
                                    </div>
                                  </div>
                                )}
                                {user.role === 'PENJUAL' && user.bankName && (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] text-sb-green font-semibold mt-1.5">
                                    <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                    {user.bankName} — {user.bankAccount} ({user.bankHolder})
                                  </span>
                                )}
                                <p className="text-[13px] text-black-58 sm:hidden mt-1 truncate">{user.email}</p>
                              </div>
                            </div>
                          </td>
                    <td className="p-4 md:p-6 text-[15px] text-black-58 hidden sm:table-cell">{user.email}</td>
                    <td className="p-4 md:p-6">
                      <span className={`inline-flex text-[11px] font-bold px-3 py-1 rounded-[50px] tracking-wider uppercase ${
                        user.role === 'ADMIN' ? 'bg-sb-house text-white' :
                        user.role === 'PENJUAL' ? 'bg-sb-light text-sb-green' :
                        'bg-gray-100 text-black-58'
                      }`}>
                        {user.role === 'PENJUAL' ? 'Penjual' : user.role === 'USER' ? 'Mahasiswa' : 'Admin'}
                      </span>
                    </td>
                    <td className="p-4 md:p-6">
                      <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${user.isActive ? 'text-sb-green' : 'text-sb-gold'}`}>
                        <span className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-sb-green' : 'bg-sb-gold animate-pulse'}`} />
                        {user.isActive ? 'Aktif' : 'Pending'}
                      </span>
                    </td>
                    <td className="p-4 md:p-6 text-right">
                      {user.role !== 'ADMIN' && (
                        <button
                          onClick={() => handleToggleStatus(user.id, user.isActive)}
                          className={`text-[13px] font-semibold px-4 py-[6px] rounded-[50px] border active:scale-95 transition-all ${
                            user.isActive
                              ? 'border-sb-red text-sb-red hover:bg-red-50'
                              : 'border-sb-accent text-sb-accent hover:bg-sb-accent/5'
                          }`}
                        >
                          {user.isActive ? 'Suspend' : 'Approve'}
                        </button>
                      )}
                    </td>
                  </tr>
                      ))}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-black-58 text-[16px]">
                            Belum ada pengguna terdaftar yang sesuai filter.
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })()}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {(() => {
            const filteredUsers = users.filter(user => {
              const matchesRole = filterRole === 'Semua' || user.role === filterRole;
              const matchesApproval = filterApproval === 'Semua' || 
                (filterApproval === 'Aktif' ? user.isActive : !user.isActive);
              const hasBank = !!(user.bankName && user.bankAccount);
              const matchesBank = filterBank === 'Semua' || 
                (filterBank === 'Ada' ? hasBank : !hasBank);
              return matchesRole && matchesApproval && matchesBank;
            });

            const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
            return totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-6 p-4 border-t border-gray-100 bg-sb-ceramic/40">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-gray-50 active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center bg-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-9 h-9 rounded-[8px] text-[14px] font-bold transition-all active:scale-95 ${
                        currentPage === page
                          ? 'bg-sb-accent text-white shadow-sm'
                          : 'bg-white text-black-87 hover:bg-gray-50 border border-gray-200'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-gray-50 active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center bg-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            );
          })()}
        </div>
      </div>
      )}

      {/* STANDS TAB */}
      {activeTab === 'stands' && (
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 flex-1 w-full animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-[24px] font-semibold text-sb-green">Daftar Stand</h3>
            <button
              onClick={() => {
                setShowStandForm(!showStandForm);
                setEditingStandId(null);
                setStandFormData({ name: '', description: '', image: '' });
              }}
              className="text-[14px] font-semibold bg-sb-accent text-white px-5 py-[9px] rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all"
            >
              {showStandForm ? 'Batal' : '+ Tambah Stand'}
            </button>
          </div>

          {/* Stand CRUD form is now rendered as a premium popup modal below the stands grid */}

          {/* Stand Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
            {(() => {
              const totalPages = Math.ceil(stands.length / standsPerPage);
              const paginatedStands = stands.slice((currentPage - 1) * standsPerPage, currentPage * standsPerPage);
              return (
                <>
                  {paginatedStands.map(stand => (
                    <div key={stand.id} className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden flex flex-col group animate-fade-in-up">
                      {stand.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={stand.image} alt={stand.name} className="h-44 w-full object-cover" />
                      ) : (
                        <div className="h-44 w-full bg-sb-ceramic flex items-center justify-center text-black-58/40">
                          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                        </div>
                      )}
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-2 mb-2">
                            <h4 className="text-[19px] font-bold text-black-87">{stand.name}</h4>
                            <span className={`inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              stand.isAvailable ? 'bg-sb-light text-sb-green' : 'bg-red-50 text-sb-red'
                            }`}>
                              {stand.isAvailable ? 'Kosong' : 'Terisi'}
                            </span>
                          </div>
                          {stand.description && (
                            <p className="text-[14px] text-black-58 leading-relaxed mb-4">{stand.description}</p>
                          )}
                          {stand.sellers && stand.sellers.length > 0 && (
                            <div className="text-[12px] text-black-58 mb-4 border-t pt-2">
                              <span className="font-semibold">Pendaftar/Penghuni:</span>
                              <ul className="list-disc pl-4 mt-1 space-y-1">
                                {stand.sellers.map((s: any) => (
                                  <li key={s.id} className={s.isActive ? 'text-sb-green font-semibold' : ''}>
                                    {s.name} {s.isActive ? '(Aktif)' : '(Pending)'}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2 border-t pt-4 mt-auto">
                          <button
                            onClick={() => handleEditStand(stand)}
                            className="text-[13px] font-semibold text-sb-accent border border-sb-accent px-4 py-[5px] rounded-[50px] hover:bg-sb-accent/5 active:scale-95 transition-all"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteStand(stand.id)}
                            className="text-[13px] font-semibold text-sb-red border border-sb-red px-4 py-[5px] rounded-[50px] hover:bg-red-50 active:scale-95 transition-all"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Pagination Controls for Stands */}
                  {totalPages > 1 && (
                    <div className="col-span-full flex justify-center items-center gap-2 mt-8">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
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
                            onClick={() => setCurrentPage(page)}
                            className={`w-9 h-9 rounded-[8px] text-[14px] font-bold transition-all active:scale-95 ${
                              currentPage === page
                                ? 'bg-sb-accent text-white shadow-md'
                                : 'bg-white text-black-87 hover:bg-gray-50 border border-gray-200 shadow-sm'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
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
            {stands.length === 0 && (
              <div className="bg-white p-12 text-center rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] col-span-full border-2 border-dashed border-gray-200">
                <div className="flex justify-center mb-4">
                  <svg className="w-12 h-12 text-black-58/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <p className="text-[16px] text-black-58">Belum ada stand terdaftar. Tambahkan stand baru!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Change Stand Modal */}
      {isStandModalOpen && selectedUserForStand && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-fade-in" onClick={() => setIsStandModalOpen(false)} />
          
          {/* Modal Content */}
          <div className="relative w-full max-w-[480px] bg-white p-6 md:p-8 rounded-[16px] shadow-2xl animate-scale-up-fade-in border border-gray-100 z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h4 className="text-[20px] font-bold text-sb-green leading-snug">Ubah Stand Penjual</h4>
                <p className="text-[14px] text-black-58 mt-1">Sesuaikan penugasan stand untuk <strong>{selectedUserForStand.name}</strong></p>
              </div>
              <button onClick={() => setIsStandModalOpen(false)} className="text-black-58 p-1 hover:text-black-87 cursor-pointer">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              <div className="relative z-50">
                <CustomDropdown
                  label="Pilih Stand / Gerai Baru"
                  value={selectedStandIdForUser}
                  onChange={val => setSelectedStandIdForUser(val)}
                  options={[
                    { value: '', label: '-- Belum Memilih Stand --' },
                    ...stands.map(stand => {
                      const isOwnStand = selectedUserForStand.standId === stand.id;
                      const isDisabled = !stand.isAvailable && !isOwnStand;
                      
                      let occName = '';
                      if (!stand.isAvailable) {
                        const occSeller = users.find(u => u.standId === stand.id);
                        if (occSeller) occName = ` - Terisi ${occSeller.name}`;
                      }

                      return {
                        value: stand.id,
                        label: `${stand.name} ${isDisabled ? `(Terisi${occName})` : isOwnStand ? '(Stand Saat Ini)' : '(Tersedia)'}`,
                        disabled: isDisabled
                      };
                    })
                  ]}
                  placeholder="Pilih Stand"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setIsStandModalOpen(false)}
                  className="px-5 py-[9px] text-[14px] font-semibold border border-gray-300 rounded-[50px] text-black-87 hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleUpdateUserStand}
                  className="px-6 py-[9px] text-[14px] font-semibold bg-sb-accent text-white rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stand Form Pop-up Modal (visual excellence) */}
      {showStandForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-fade-in" onClick={() => {
            setShowStandForm(false);
            setEditingStandId(null);
            setStandFormData({ name: '', description: '', image: '' });
          }} />
          
          {/* Modal Content */}
          <div className="relative w-full max-w-[500px] bg-white p-6 md:p-8 rounded-[16px] shadow-2xl animate-scale-up-fade-in border border-gray-100 z-10 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="text-[20px] font-bold text-sb-green leading-snug">
                  {editingStandId ? 'Edit Stand' : 'Tambah Stand Baru'}
                </h4>
                <p className="text-[14px] text-black-58 mt-1">
                  {editingStandId ? 'Ubah informasi stand yang sudah terdaftar' : 'Buat stand baru untuk diisi oleh penjual'}
                </p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setShowStandForm(false);
                  setEditingStandId(null);
                  setStandFormData({ name: '', description: '', image: '' });
                }} 
                className="text-black-58 p-1 hover:text-black-87 cursor-pointer"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateOrUpdateStand} className="space-y-4 pt-2">
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={standFormData.name}
                  onChange={e => setStandFormData({ ...standFormData, name: e.target.value })}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Kode Stand (misal: A1)
                </label>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={standFormData.description}
                  onChange={e => setStandFormData({ ...standFormData, description: e.target.value })}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Penjelasan Stand
                </label>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-black-58 uppercase tracking-wider mb-2">Foto Stand</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-sb-light/40 file:text-sb-green hover:file:bg-sb-light/60 cursor-pointer"
                />
                {standFormData.image && (
                  <div className="mt-4">
                    <p className="text-[12px] text-black-58 mb-1">Preview:</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={standFormData.image} alt="Preview" className="h-28 w-full object-cover rounded-lg border" />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowStandForm(false);
                    setEditingStandId(null);
                    setStandFormData({ name: '', description: '', image: '' });
                  }}
                  className="px-5 py-[9px] text-[14px] font-semibold border border-gray-300 rounded-[50px] text-black-87 hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-[9px] text-[14px] font-semibold bg-sb-accent text-white rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all cursor-pointer"
                >
                  {editingStandId ? 'Perbarui Stand' : 'Simpan Stand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 flex-1 w-full animate-fade-in">
          <h3 className="text-[24px] font-semibold text-sb-green mb-6">Daftar Semua Pesanan</h3>
          
          <div className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-sb-ceramic border-b border-gray-200">
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">ID & Waktu</th>
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Pembeli & Penjual</th>
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Menu & Detail</th>
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Total</th>
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider">Status</th>
                    <th className="p-4 md:p-6 text-[13px] font-bold text-black-58 uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(() => {
                    const totalPages = Math.ceil(orders.length / ordersPerPage);
                    const paginatedOrders = orders.slice((currentPage - 1) * ordersPerPage, currentPage * ordersPerPage);
                    return (
                      <>
                        {paginatedOrders.map((order, i) => {
                          const statusInfo = getStatusLabel(order.status);
                          return (
                            <tr key={order.id} className="hover:bg-sb-canvas/50 transition-colors animate-fade-in-up" style={{ animationDelay: `${i * 40}ms` }}>
                              <td className="p-4 md:p-6 align-top">
                                <p className="text-[13px] font-bold text-black-87">#{order.id.substring(0, 8)}</p>
                                <p className="text-[12px] text-black-58 mt-1">
                                  {new Date(order.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </td>
                              <td className="p-4 md:p-6 align-top">
                                <div className="space-y-1">
                                  <p className="text-[14px] text-black-87 font-semibold">
                                    <span className="text-[11px] uppercase text-black-58 block">Pembeli:</span>
                                    {order.buyer?.name || 'User'}
                                  </p>
                                  <p className="text-[14px] text-sb-accent font-semibold">
                                    <span className="text-[11px] uppercase text-black-58 block">Penjual:</span>
                                    {order.seller?.name || 'Toko'}
                                  </p>
                                </div>
                              </td>
                              <td className="p-4 md:p-6 align-top min-w-[200px]">
                                <ul className="space-y-2">
                                  {order.items?.map((item: any) => (
                                    <li key={item.id} className="text-[13px] border-l-2 border-sb-light pl-2">
                                      <div className="font-bold text-black-87">
                                        {item.menu?.name} <span className="text-black-58 text-[11px]">x{item.quantity}</span>
                                      </div>
                                      {item.menu?.description && (
                                        <p className="text-[11px] text-black-58 italic line-clamp-1">{item.menu.description}</p>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </td>
                              <td className="p-4 md:p-6 align-top">
                                <p className="text-[15px] font-bold text-black-87">Rp {order.totalAmount.toLocaleString('id-ID')}</p>
                              </td>
                              <td className="p-4 md:p-6 align-top">
                                <span className={`inline-flex text-[11px] font-bold px-3 py-1 rounded-[50px] tracking-wider uppercase ${statusInfo.color}`}>
                                  {statusInfo.label}
                                </span>
                              </td>
                              <td className="p-4 md:p-6 align-top text-right">
                                {(order.status === 'PAID' || order.status === 'PREPARING') && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'REJECTED')}
                                    className="text-[12px] font-bold text-sb-red border border-sb-red px-3 py-1.5 rounded-[50px] hover:bg-red-50 active:scale-95 transition-all"
                                  >
                                    Reject
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {orders.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-12 text-center text-black-58 text-[16px]">
                              Belum ada pesanan dalam sistem.
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls for Orders */}
          {(() => {
            const totalPages = Math.ceil(orders.length / ordersPerPage);
            return totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-6 p-4 border-t border-gray-100 bg-sb-ceramic/40 rounded-b-[12px]">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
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
                      onClick={() => setCurrentPage(page)}
                      className={`w-9 h-9 rounded-[8px] text-[14px] font-bold transition-all active:scale-95 ${
                        currentPage === page
                          ? 'bg-sb-accent text-white shadow-md'
                          : 'bg-white text-black-87 hover:bg-gray-50 border border-gray-200 shadow-sm'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-2 border border-gray-200 rounded-[8px] disabled:opacity-40 hover:bg-white active:scale-95 transition-all text-black-87 shrink-0 flex items-center justify-center bg-white shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            );
          })()}
        </div>
      )}

      <Footer />
    </main>
  );
}
