'use client';
import { useRouter, usePathname } from 'next/navigation';

interface NavbarProps {
  profile: { name: string; role: string } | null;
  onLogout: () => void;
}

export default function Navbar({ profile, onLogout }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const navLinks = [
    { label: 'Menu', href: '/' },
    ...(profile ? [{ label: 'Pesanan Saya', href: '/orders' }] : []),
  ];

  return (
    <header className="bg-white sticky top-0 z-50 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.06),0_0_2px_rgba(0,0,0,0.07)]">
      <div className="max-w-[1440px] w-full mx-auto px-4 md:px-6 lg:px-10 h-[72px] md:h-[83px] lg:h-[99px] flex items-center justify-between">
        {/* Left: Logo + Nav Links */}
        <div className="flex items-center gap-8">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 group"
          >
            {/* Logo Circle */}
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-sb-green flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <img src="/logo-icon-white.svg" className="w-5 h-5 md:w-6 md:h-6" alt="KantinNow Logo" />
            </div>
            <span className="text-xl md:text-2xl font-semibold text-sb-green tracking-tight">
              KantinNow
            </span>
          </button>

          {/* Nav Links — Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <button
                key={link.href}
                onClick={() => router.push(link.href)}
                className={`px-4 py-2 text-[14px] font-semibold rounded-full transition-colors ${
                  pathname === link.href
                    ? 'text-sb-green bg-sb-light/40'
                    : 'text-black-87 hover:bg-black/5'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Auth Actions */}
        <div className="flex items-center gap-3">
          {profile ? (
            <>
              {/* Role Badge */}
              {(profile.role === 'ADMIN' || profile.role === 'PENJUAL') && (
                <button
                  onClick={() => router.push(profile.role === 'ADMIN' ? '/admin' : '/seller')}
                  className="hidden sm:inline-flex text-[12px] font-bold px-3 py-1 rounded-full bg-sb-house text-white tracking-wider uppercase"
                >
                  {profile.role === 'ADMIN' ? 'Admin' : 'Seller'}
                </button>
              )}
              <span className="hidden sm:inline text-[14px] font-medium text-black-87 truncate max-w-[120px]">
                {profile.name}
              </span>
              <button
                onClick={onLogout}
                className="text-[14px] font-semibold text-black-87 px-4 py-[7px] border border-black-87 rounded-[50px] hover:bg-black/5 active:scale-95 transition-all"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => router.push('/login')}
                className="text-[14px] font-semibold text-black-87 px-4 py-[7px] border border-black-87 rounded-[50px] hover:bg-black/5 active:scale-95 transition-all"
              >
                Sign in
              </button>
              <button
                onClick={() => router.push('/login')}
                className="text-[14px] font-semibold text-white bg-black px-4 py-[7px] border border-black rounded-[50px] hover:bg-black/80 active:scale-95 transition-all"
              >
                Join now
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
