'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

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

interface Stand {
  id: string;
  name: string;
  description: string | null;
  isAvailable: boolean;
}

export default function Login() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'USER' | 'PENJUAL'>('USER');
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [standId, setStandId] = useState('');
  const [stands, setStands] = useState<Stand[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isLogin && role === 'PENJUAL') {
      fetchAvailableStands();
    }
  }, [isLogin, role]);

  const fetchAvailableStands = async () => {
    try {
      const res = await fetch('/api/backend/stands?available=true');
      const data = await res.json();
      if (res.ok) {
        setStands(data.stands || []);
        if (data.stands && data.stands.length > 0) {
          setStandId(data.stands[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    const endpoint = isLogin ? '/api/backend/auth/login' : '/api/backend/auth/register';

    try {
      // Validasi penjual wajib pilih stand
      if (!isLogin && role === 'PENJUAL' && !standId) {
        throw new Error('Anda harus memilih stand yang tersedia');
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isLogin 
          ? { email: formData.email, password: formData.password } 
          : { ...formData, role, standId }
        )
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');

      if (isLogin) {
        if (data.user.role === 'ADMIN') router.push('/admin');
        else if (data.user.role === 'PENJUAL') router.push('/seller');
        else router.push('/');
      } else {
        setIsLogin(true);
        setErrorMsg('Registrasi berhasil! Silakan login.');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sb-canvas flex flex-col">
      {/* Top nav bar */}
      <header className="bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.06),0_0_2px_rgba(0,0,0,0.07)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10 h-[72px] md:h-[83px] flex items-center">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 group"
          >
            <div className="w-10 h-10 rounded-full bg-sb-green flex items-center justify-center group-hover:scale-105 transition-transform">
              <img src="/logo-icon-white.svg" className="w-5 h-5" alt="KantinNow Logo" />
            </div>
            <span className="text-xl font-semibold text-sb-green tracking-tight">KantinNow</span>
          </button>
        </div>
      </header>

      {/* Form Card */}
      <div className="flex-1 flex items-center justify-center p-4 py-12 md:py-20">
        <div className="w-full max-w-[480px] animate-fade-in-up">
          {/* Card */}
          <div className="bg-white p-8 md:p-10 rounded-[12px] shadow-[0_0_0.5px_rgba(0,0,0,0.14),0_1px_1px_rgba(0,0,0,0.24)]">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-sb-light rounded-full flex items-center justify-center mx-auto mb-5">
                <svg className="w-8 h-8 text-sb-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isLogin ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  )}
                </svg>
              </div>
              <h1 className="text-[24px] md:text-[28px] font-semibold text-black-87 mb-2">
                {isLogin ? 'Selamat Datang' : 'Buat Akun Baru'}
              </h1>
              <p className="text-[16px] text-black-58 leading-relaxed">
                {isLogin ? 'Masuk ke akun KantinNow kamu.' : 'Bergabung dengan KantinNow sekarang.'}
              </p>
            </div>

            {/* Error / Success Message */}
            {errorMsg && (
              <div
                className={`p-4 rounded-[12px] mb-6 text-[14px] font-medium flex items-center gap-3 animate-fade-in ${
                  errorMsg.includes('berhasil')
                    ? 'bg-sb-light/30 text-sb-green'
                    : 'bg-red-50 text-sb-red'
                }`}
              >
                <span className="shrink-0">
                  {errorMsg.includes('berhasil') ? '✓' : '✕'}
                </span>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Role Selector (Register only) */}
              {!isLogin && (
                <>
                  <div className="flex bg-sb-ceramic rounded-[50px] p-1">
                    <button
                      type="button"
                      onClick={() => setRole('USER')}
                      className={`flex-1 py-[9px] text-[14px] font-semibold rounded-[50px] transition-all flex items-center justify-center ${
                        role === 'USER'
                          ? 'bg-white text-sb-green shadow-sm'
                          : 'text-black-58 hover:text-black-87'
                      }`}
                    >
                      <svg className="w-4 h-4 mr-1.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      </svg>
                      Mahasiswa
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('PENJUAL')}
                      className={`flex-1 py-[9px] text-[14px] font-semibold rounded-[50px] transition-all flex items-center justify-center ${
                        role === 'PENJUAL'
                          ? 'bg-white text-sb-green shadow-sm'
                          : 'text-black-58 hover:text-black-87'
                      }`}
                    >
                      <svg className="w-4 h-4 mr-1.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                      Penjual
                    </button>
                  </div>

                  {role === 'PENJUAL' && (
                    <div className="bg-sb-gold-lightest border border-sb-gold/30 rounded-[12px] p-4 text-[13px] text-black-58 leading-relaxed animate-fade-in space-y-3 relative z-30">
                      <p><span className="font-semibold text-sb-gold">Info:</span> Akun penjual memerlukan persetujuan admin sebelum bisa mulai berjualan.</p>
                      
                      {stands.length > 0 ? (
                        <div className="space-y-1 relative z-30">
                          <CustomDropdown
                            label="Pilih Stand"
                            value={standId}
                            onChange={val => setStandId(val)}
                            options={stands.map(s => ({
                              value: s.id,
                              label: s.name
                            }))}
                            placeholder="Pilih Stand"
                          />
                        </div>
                      ) : (
                        <p className="text-sb-red font-semibold">Saat ini tidak ada stand kosong yang tersedia. Anda belum dapat mendaftar sebagai penjual.</p>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                    <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                      Nama Lengkap
                    </label>
                  </div>
                </>
              )}

              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Email
                </label>
              </div>

              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder=" "
                  className="peer w-full px-4 pt-5 pb-2 bg-white border border-gray-300 rounded-[12px] text-[16px] text-black-87 focus:outline-none focus:border-sb-accent focus:ring-1 focus:ring-sb-accent transition-all"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <label className="absolute left-4 top-2 text-[12px] font-semibold text-black-58 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[16px] peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-[12px] peer-focus:font-semibold peer-focus:text-sb-accent transition-all pointer-events-none">
                  Password
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-sb-accent text-white font-semibold text-[16px] py-[14px] rounded-[50px] hover:bg-[#00623e] active:scale-95 transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Memproses...
                    </span>
                  ) : isLogin ? 'Sign in' : 'Buat Akun'}
                </button>
              </div>
            </form>

            {/* Toggle Login/Register */}
            <div className="mt-8 pt-8 border-t border-gray-200 text-center">
              <p className="text-[14px] text-black-58 mb-4">
                {isLogin ? 'Belum punya akun?' : 'Sudah punya akun?'}
              </p>
              <button
                onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }}
                className="text-[14px] font-semibold text-sb-accent px-6 py-[9px] border border-sb-accent rounded-[50px] hover:bg-sb-accent/5 active:scale-95 transition-all"
              >
                {isLogin ? 'Daftar Sekarang' : 'Sign in'}
              </button>
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={() => router.push('/')}
                className="text-[14px] text-black-58 hover:text-black-87 transition-colors inline-flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Kembali ke Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
