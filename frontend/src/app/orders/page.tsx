'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function OrdersPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterPayment, setFilterPayment] = useState<string>('ALL');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const ordersPerPage = 10;

  useEffect(() => {
    checkAuthAndFetch();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterPayment]);

  const checkAuthAndFetch = async () => {
    try {
      const profileRes = await fetch('/api/backend/auth/profile');
      if (!profileRes.ok) {
        router.push('/login');
        return;
      }
      const profileData = await profileRes.json();
      setProfile(profileData.user);

      const ordersRes = await fetch('/api/backend/orders');
      const ordersData = await ordersRes.json();
      if (ordersRes.ok) setOrders(ordersData.orders || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/backend/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handlePay = async (orderId: string) => {
    setPayingOrderId(orderId);
    try {
      const res = await fetch(`/api/backend/orders/${orderId}/payment`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        if (data.snapToken) {
          // @ts-ignore
          window.snap.pay(data.snapToken, {
            onSuccess: function () {
              alert('Pembayaran sukses!');
              checkAuthAndFetch();
            },
            onPending: function () {
              alert('Menunggu pembayaran!');
              checkAuthAndFetch();
            },
            onError: function () {
              alert('Pembayaran gagal!');
            }
          });
        } else {
          alert('Gagal mendapatkan token pembayaran');
        }
      } else {
        alert(data.error || 'Gagal memulai pembayaran');
      }
    } catch (error) {
      console.error(error);
      alert('Terjadi kesalahan saat memulai pembayaran');
    } finally {
      setPayingOrderId(null);
    }
  };

  const statusConfig: Record<string, { label: string; bg: string; text: string; icon: React.ReactNode }> = {
    PENDING: {
      label: 'Menunggu Pembayaran',
      bg: 'bg-gray-100',
      text: 'text-black-58',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    PAID: {
      label: 'Menunggu Konfirmasi',
      bg: 'bg-sb-light',
      text: 'text-sb-green',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
        </svg>
      )
    },
    PREPARING: {
      label: 'Diproses',
      bg: 'bg-sb-gold-lightest',
      text: 'text-sb-gold',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0 animate-spin" style={{ animationDuration: '3s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
      )
    },
    READY: {
      label: 'Siap Diambil',
      bg: 'bg-sb-accent',
      text: 'text-white',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      )
    },
    COMPLETED: {
      label: 'Selesai',
      bg: 'bg-sb-house',
      text: 'text-white',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    CANCELLED: {
      label: 'Dibatalkan',
      bg: 'bg-red-50',
      text: 'text-sb-red',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
        </svg>
      )
    },
    REJECTED: {
      label: 'Ditolak',
      bg: 'bg-red-100',
      text: 'text-sb-red',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
        </svg>
      )
    },
    FAILED: {
      label: 'Gagal',
      bg: 'bg-red-50',
      text: 'text-sb-red',
      icon: (
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
        </svg>
      )
    },
  };

  const midtransClientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';
  const snapScript = isProd ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';

  const filteredOrders = orders.filter(order => {
    // 1. Filter by Order Status
    if (filterStatus !== 'ALL') {
      if (filterStatus === 'PENDING' && order.status !== 'PENDING') return false;
      if (filterStatus === 'PAID' && order.status !== 'PAID') return false;
      if (filterStatus === 'PREPARING' && order.status !== 'PREPARING') return false;
      if (filterStatus === 'READY' && order.status !== 'READY') return false;
      if (filterStatus === 'COMPLETED' && order.status !== 'COMPLETED') return false;
      if (filterStatus === 'CANCELLED_FAILED' && !['CANCELLED', 'FAILED', 'REJECTED'].includes(order.status)) return false;
    }

    // 2. Filter by Payment Status
    if (filterPayment !== 'ALL') {
      const isPaid = ['PAID', 'PREPARING', 'READY', 'COMPLETED'].includes(order.status);
      if (filterPayment === 'UNPAID' && order.status !== 'PENDING') return false;
      if (filterPayment === 'PAID' && !isPaid) return false;
    }

    return true;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * ordersPerPage, currentPage * ordersPerPage);

  if (loading) return (
    <main className="min-h-screen flex flex-col">
      <Navbar profile={null} onLogout={() => { }} />
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-sb-green border-t-transparent rounded-full animate-spin" />
          <p className="text-black-58 text-[14px]">Memuat pesanan...</p>
        </div>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen flex flex-col bg-sb-canvas">
      <Script
        src={snapScript}
        data-client-key={midtransClientKey}
        strategy="afterInteractive"
      />

      <Navbar profile={profile} onLogout={handleLogout} />

      {/* Feature Band */}
      <section className="bg-sb-house text-white">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-10 md:py-14">
          <h1 className="text-[28px] md:text-[40px] font-semibold mb-2 leading-[1.1] tracking-tight animate-fade-in-up">
            Pesanan Saya
          </h1>
          <p className="text-[16px] md:text-[19px] text-white/70 leading-relaxed animate-fade-in-up" style={{ animationDelay: '80ms' }}>
            Lacak status pesanan dan riwayat transaksi Anda.
          </p>
        </div>
      </section>

      {/* Orders List */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-8 md:py-12 flex-1 w-full">
        {orders.length === 0 ? (
          <div className="bg-white p-12 md:p-16 text-center rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
            <div className="w-20 h-20 bg-sb-ceramic rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-black-58/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <h2 className="text-[24px] font-semibold text-black-87 mb-2">Belum Ada Pesanan</h2>
            <p className="text-[16px] text-black-58 mb-8 max-w-md mx-auto">
              Anda belum pernah melakukan pemesanan. Yuk mulai pesan dari menu kantin favorit Anda!
            </p>
            <button
              onClick={() => router.push('/')}
              className="bg-sb-accent text-white font-semibold text-[16px] px-8 py-[14px] rounded-[50px] active:scale-95 transition-all hover:bg-[#00623e]"
            >
              Lihat Menu
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Filter Section */}
            <div className="bg-white rounded-[12px] p-5 md:p-6 shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
              <div className="flex flex-col lg:flex-row gap-6 justify-between lg:items-center">
                {/* Status Pesanan Filter */}
                <div className="flex-1">
                  <h4 className="text-[13px] font-bold text-black-87 uppercase tracking-wider mb-3">Status Pesanan</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: 'ALL', label: 'Semua Status' },
                      { key: 'PENDING', label: 'Menunggu Pembayaran' },
                      { key: 'PAID', label: 'Menunggu Konfirmasi' },
                      { key: 'PREPARING', label: 'Sedang Diproses' },
                      { key: 'READY', label: 'Siap Diambil' },
                      { key: 'COMPLETED', label: 'Selesai' },
                      { key: 'CANCELLED_FAILED', label: 'Dibatalkan / Ditolak' }
                    ].map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setFilterStatus(tab.key)}
                        className={`text-[13px] font-semibold px-4 py-2 rounded-[50px] transition-all duration-200 active:scale-95 ${filterStatus === tab.key
                            ? 'bg-sb-green text-white shadow-sm'
                            : 'bg-sb-canvas text-black-87 hover:bg-gray-200'
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status Pembayaran Filter */}
                <div className="lg:border-l lg:border-gray-200 lg:pl-6">
                  <h4 className="text-[13px] font-bold text-black-87 uppercase tracking-wider mb-3">Status Pembayaran</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: 'ALL', label: 'Semua Pembayaran' },
                      { key: 'UNPAID', label: 'Belum Dibayar' },
                      { key: 'PAID', label: 'Sudah Dibayar' }
                    ].map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setFilterPayment(tab.key)}
                        className={`text-[13px] font-semibold px-4 py-2 rounded-[50px] transition-all duration-200 active:scale-95 ${filterPayment === tab.key
                            ? 'bg-sb-accent text-white shadow-sm'
                            : 'bg-sb-canvas text-black-87 hover:bg-gray-200'
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Filtered Orders List */}
            {filteredOrders.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] animate-fade-in-up">
                <div className="w-16 h-16 bg-sb-ceramic rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-black-58/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h3 className="text-[18px] font-bold text-black-87 mb-1">Pesanan Tidak Ditemukan</h3>
                <p className="text-[14px] text-black-58 mb-4 max-w-sm mx-auto">
                  Tidak ada pesanan yang sesuai dengan filter yang Anda pilih.
                </p>
                <button
                  onClick={() => { setFilterStatus('ALL'); setFilterPayment('ALL'); }}
                  className="text-[14px] font-bold text-sb-accent hover:underline active:scale-95 transition-all"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="space-y-4 stagger-children">
                {paginatedOrders.map(order => {
                  const config = statusConfig[order.status] || statusConfig.PENDING;
                  const dateStr = new Date(order.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                  });

                  return (
                    <div key={order.id} className="bg-white rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)] overflow-hidden animate-fade-in-up">
                      {/* Status bar */}
                      <div className={`h-1.5 ${order.status === 'COMPLETED' ? 'bg-sb-house' :
                          order.status === 'READY' ? 'bg-sb-accent' :
                            order.status === 'PREPARING' ? 'bg-sb-gold' :
                              order.status === 'PAID' ? 'bg-sb-green' :
                                order.status === 'CANCELLED' || order.status === 'FAILED' ? 'bg-sb-red' :
                                  'bg-gray-300'
                        }`} />

                      <div className="p-5 md:p-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <h3 className="text-[15px] font-bold text-black-87 uppercase tracking-wider">
                                Order #{order.id.slice(0, 8)}
                              </h3>
                            </div>
                            <p className="text-[13px] text-black-58">{dateStr}</p>
                            {order.seller && (
                              <p className="text-[14px] text-black-87 mt-1">
                                <span className="text-black-58">Dari:</span> <span className="font-semibold">{order.seller.name}</span>
                              </p>
                            )}

                            {/* Status Pesanan Label */}
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-[13px] text-black-58">Status Pesanan:</span>
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] text-[12px] font-bold uppercase ${config.bg} ${config.text}`}>
                                {config.icon} {config.label}
                              </span>
                            </div>

                            {/* Status Pembayaran Label */}
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[13px] text-black-58">Status Pembayaran:</span>
                              {order.status === 'PENDING' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-[12px] font-semibold bg-red-50 text-sb-red border border-sb-red/10">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sb-red animate-pulse" />
                                  Menunggu Pembayaran
                                </span>
                              ) : ['PAID', 'PREPARING', 'READY', 'COMPLETED'].includes(order.status) ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-[12px] font-semibold bg-emerald-50 text-sb-green border border-sb-green/10">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sb-green" />
                                  Selesai Pembayaran
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-[12px] font-semibold bg-gray-50 text-black-58 border border-gray-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                                  Dibatalkan / Ditolak
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[22px] font-bold text-black-87 sm:text-right">
                            Rp {order.totalAmount.toLocaleString('id-ID')}
                          </p>
                        </div>

                        {/* Items */}
                        <div className="bg-sb-canvas rounded-[8px] p-4">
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

                        {/* Status Message */}
                        {order.status === 'READY' && (
                          <div className="mt-4 bg-sb-light/30 border border-sb-accent/20 rounded-[12px] p-4 flex items-center gap-3 animate-fade-in">
                            <svg className="w-6 h-6 text-sb-green shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            <div>
                              <p className="text-[14px] font-semibold text-sb-green">Pesanan Siap!</p>
                              <p className="text-[13px] text-black-58">Silakan ambil pesanan Anda di toko.</p>
                            </div>
                          </div>
                        )}

                        {/* "Bayar Sekarang" Button for Pending Orders */}
                        {order.status === 'PENDING' && (
                          <div className="mt-4 flex justify-end">
                            <button
                              disabled={payingOrderId !== null}
                              onClick={() => handlePay(order.id)}
                              className="bg-sb-accent hover:bg-[#00623e] text-white font-bold text-[14px] px-6 py-2.5 rounded-[50px] transition-all active:scale-95 flex items-center gap-2 shadow-sm disabled:opacity-50"
                            >
                              {payingOrderId === order.id ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  Memproses...
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                  </svg>
                                  Bayar Sekarang
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-8 bg-white p-3 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.12)]">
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
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
