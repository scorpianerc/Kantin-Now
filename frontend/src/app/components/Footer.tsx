'use client';

export default function Footer() {
  return (
    <footer className="bg-sb-house text-white mt-auto">
      {/* Main Footer */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-sb-accent flex items-center justify-center">
                <img src="/logo-icon-white.svg" className="w-5 h-5" alt="KantinNow Logo" />
              </div>
              <span className="text-xl font-semibold tracking-tight">KantinNow</span>
            </div>
            <p className="text-white/70 text-[14px] leading-relaxed max-w-xs">
              Aplikasi pemesanan makanan kampus. Pesan dari kantin favoritmu, bayar online, dan ambil tanpa antri.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-[14px] font-bold uppercase tracking-widest mb-4 text-white/50">
              Quick Links
            </h3>
            <ul className="space-y-3">
              <li>
                <a href="/" className="text-[16px] text-white/70 hover:text-white transition-colors">
                  Menu
                </a>
              </li>
              <li>
                <a href="/login" className="text-[16px] text-white/70 hover:text-white transition-colors">
                  Sign In
                </a>
              </li>
              <li>
                <a href="/orders" className="text-[16px] text-white/70 hover:text-white transition-colors">
                  Pesanan Saya
                </a>
              </li>
            </ul>
          </div>

          {/* Info */}
          <div>
            <h3 className="text-[14px] font-bold uppercase tracking-widest mb-4 text-white/50">
              Informasi
            </h3>
            <ul className="space-y-3">
              <li className="text-[16px] text-white/70 flex items-center gap-2">
                <svg className="w-5 h-5 text-sb-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Kampus Universitas</span>
              </li>
              <li className="text-[16px] text-white/70 flex items-center gap-2">
                <svg className="w-5 h-5 text-sb-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>07:00 — 17:00 WIB</span>
              </li>
              <li className="text-[16px] text-white/70 flex items-center gap-2">
                <svg className="w-5 h-5 text-sb-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>support@kantinnow.com</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 py-6 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-[13px] text-white/50">
            © 2026 KantinNow. All rights reserved.
          </p>
          <p className="text-[13px] text-white/50">
            Microservices Architecture
          </p>
        </div>
      </div>
    </footer>
  );
}
