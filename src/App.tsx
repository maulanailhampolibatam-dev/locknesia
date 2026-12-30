import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
  Cpu,
  ExternalLink,
  Instagram,
  KeyRound,
  LockOpen,
  MapPin,
  Menu,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Vault,
  Watch,
  Wrench,
  X,
} from 'lucide-react';
import { KeyFobCanvas, type InspectMode } from './components/KeyFobCanvas';
import { LocknesiaLogo } from './components/LocknesiaLogo';
import { TiltCard } from './components/TiltCard';
import { WhatsAppForm } from './components/WhatsAppForm';

gsap.registerPlugin(ScrollTrigger);

const WA_BASE = 'https://wa.me/6282268335518';
const WA_EMERGENCY = `${WA_BASE}?text=${encodeURIComponent(
  'Halo LOCKNESIA (Faisal Nurda), saya butuh layanan darurat kunci 24 jam di area Batam/Kepri.'
)}`;
const WA_DEVELOPER = `https://wa.me/6282287094835?text=${encodeURIComponent(
  'Halo Maulana Ilham, saya tertarik dengan jasa pembuatan website seperti LOCKNESIA.'
)}`;

const CAR_BRANDS = [
  'Toyota',
  'Honda',
  'Suzuki',
  'Mitsubishi',
  'Daihatsu',
  'Mazda',
  'Nissan',
  'Wuling',
  'Volkswagen (VW)',
  'Subaru',
  'Ford',
  'Hyundai',
  'Kia',
];

const MOTO_BRANDS = [
  'Vespa Piaggio',
  'Yamaha NMAX',
  'Yamaha Aerox',
  'Yamaha Lexi',
  'Yamaha FreeGo',
  'Honda PCX',
  'Honda Vario 150/160',
  'Honda ADV',
  'Honda Scoopy',
  'Honda Stylo',
  'Suzuki GSX-R150',
];

const INSPECT_OPTIONS: Array<{
  id: InspectMode;
  label: string;
  caption: string;
  actionOnLabel?: string;
  actionOffLabel?: string;
}> = [
  {
    id: 'scroll',
    label: 'Scroll',
    caption: 'Gulir ke bawah untuk menjelajahi Kunci 3D, Servis Jam & Buka Brankas.',
  },
  {
    id: 'key',
    label: 'Kunci 3D',
    caption: 'Smart key obsidian & trim krom — buka 3 lapisan PCB & bilah CNC.',
    actionOnLabel: 'Tutup Casing',
    actionOffLabel: 'Buka Exploded',
  },
  {
    id: 'watch',
    label: 'Jam',
    caption: 'Servis jam tangan presisi — lihat susunan kaca safir, dial & roda gigi.',
    actionOnLabel: 'Rakit Jam',
    actionOffLabel: 'Buka Mesin',
  },
  {
    id: 'safe',
    label: 'Brankas',
    caption: 'Putar roda vault, tarik baut baja & buka pintu brankas tanpa merusak.',
    actionOnLabel: 'Kunci Brankas',
    actionOffLabel: 'Buka Brankas',
  },
];

export function App() {
  const [inspectMode, setInspectMode] = useState<InspectMode>('scroll');
  const [actionActive, setActionActive] = useState(false);
  const [heroProgress, setHeroProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showFloatWa, setShowFloatWa] = useState(false);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const headlineParallaxRef = useRef<HTMLDivElement | null>(null);

  const activeInspect =
    INSPECT_OPTIONS.find((item) => item.id === inspectMode) ?? INSPECT_OPTIONS[0];

  const handleModeChange = (nextMode: InspectMode) => {
    setInspectMode(nextMode);
    // Default showcase state when manually picking a tab feels exciting & immediate
    setActionActive(nextMode === 'safe' || nextMode === 'watch');
  };

  const handlePointerParallax = (px: number, py: number) => {
    const el = headlineParallaxRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${(-px * 18).toFixed(1)}px, ${(-py * 12).toFixed(1)}px, 0)`;
  };

  // Active chapter title rendered giant BEHIND the 3D WebGL objects for cinema depth
  const activeChapterKey: 'key' | 'watch' | 'safe' =
    inspectMode !== 'scroll'
      ? inspectMode
      : heroProgress < 0.34
        ? 'key'
        : heroProgress < 0.66
          ? 'watch'
          : 'safe';

  const behindHeadline =
    activeChapterKey === 'key'
      ? { top: 'SMART', bottom: 'KEY' }
      : activeChapterKey === 'watch'
        ? { top: 'SERVIS', bottom: 'JAM' }
        : { top: 'BUKA', bottom: 'BRANKAS' };

  // Dynamic caption strictly reflecting scroll stage when in 'scroll' mode
  const dynamicCaption =
    inspectMode !== 'scroll'
      ? activeInspect.caption
      : heroProgress < 0.1
        ? 'Gulir ke bawah untuk membuka 3 lapisan smart key 3D.'
        : heroProgress < 0.32
          ? '01 · Smart Key — chip immobilizer, koil LF & bilah CNC.'
          : heroProgress < 0.44
            ? 'Transisi ke layanan servis jam tangan presisi...'
            : heroProgress < 0.64
              ? '02 · Servis Jam — kaca safir terangkat, roda gigi mesin berputar.'
              : heroProgress < 0.78
                ? '03 · Brankas — memutar roda vault & membuka kunci baja...'
                : heroProgress < 0.94
                  ? 'Brankas terbuka — baut pengunci tertarik & pintu baja berayun.'
                  : 'Lanjut gulir untuk detail layanan & pemesanan WhatsApp.';

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Show floating WhatsApp button only AFTER exiting the sticky 3D Hero track
  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('beranda');
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      setShowFloatWa(rect.bottom <= window.innerHeight * 0.92);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth scroll-linked text & card choreography (GSAP + ScrollTrigger scrub)
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-scroll-item]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 50, opacity: 0.08 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              end: 'top 62%',
              scrub: 0.65,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-scroll-card]').forEach((el, idx) => {
        const offset = (idx % 3) * 14;
        gsap.fromTo(
          el,
          { y: 56 + offset, scale: 0.96, opacity: 0.06 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 96%',
              end: 'top 66%',
              scrub: 0.7,
            },
          }
        );
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={pageRef} className="relative min-h-screen bg-[#080A0F] text-slate-100 overflow-x-clip">
      {/* 1. Sleek solid full-width studio navbar — no floating AI pill */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#1E2534] bg-[#080A0F]/95">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-md shrink-0"
          >
            <LocknesiaLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <a href="#tentang" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Tentang
            </a>
            <a href="#teknologi-3d" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Teknologi
            </a>
            <a href="#layanan" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Layanan
            </a>
            <a href="#estimasi" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Estimasi Cepat
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={WA_EMERGENCY}
              target="_blank"
              rel="noopener noreferrer"
              className="cta-cobalt inline-flex items-center gap-1.5 sm:gap-2 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Darurat 24 Jam</span>
              <span className="sm:hidden">Darurat</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#242D40] text-slate-200 hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#1E2534] bg-[#0B0E15] px-4 py-3 flex flex-col gap-1 text-sm font-medium text-slate-200">
            {[
              { id: 'tentang', label: 'Tentang LOCKNESIA' },
              { id: 'teknologi-3d', label: 'Teknologi Kunci' },
              { id: 'layanan', label: 'Layanan Spesialis' },
              { id: 'merek', label: 'Merek Kendaraan' },
              { id: 'estimasi', label: 'Estimasi Cepat' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-left px-3 py-2.5 rounded-lg hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main>
        {/* 2. STICKY SCROLL-DRIVEN 3D HERO (Key -> Watch -> Opening Safe) */}
        <section id="beranda" className="relative h-[310vh] sm:h-[340vh] bg-[#080A0F]">
          <div className="sticky top-0 h-[100svh] min-h-[600px] flex flex-col justify-between overflow-hidden pt-[84px] sm:pt-[96px] pb-5 sm:pb-7 px-4 sm:px-6 lg:px-8 bg-[#080A0F]">
            {/* Layer 1: Flat matte oversized HEADLINE BEHIND the 3D WebGL objects — zero gradient */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-[1] flex items-center justify-center overflow-hidden pointer-events-none select-none"
            >
              <div
                ref={headlineParallaxRef}
                className="flex flex-col items-center justify-center text-center leading-[0.84] font-display font-bold uppercase tracking-[-0.04em] will-change-transform"
              >
                <span
                  className="text-white/25"
                  style={{ fontSize: 'clamp(4.2rem, 16vw, 13.5rem)' }}
                >
                  {behindHeadline.top}
                </span>
                <span
                  className="text-white/15 -mt-1 sm:-mt-3"
                  style={{ fontSize: 'clamp(4.2rem, 16vw, 13.5rem)' }}
                >
                  {behindHeadline.bottom}
                </span>
              </div>
            </div>

            {/* Layer 2: Transparent Real-3D Canvas (Key Fob, Luxury Watch, Armored Safe) */}
            <KeyFobCanvas
              inspectMode={inspectMode}
              actionActive={actionActive}
              onScrollStageChange={setHeroProgress}
              onPointerParallax={handlePointerParallax}
            />

            {/* Layer 3: Subtle bottom border transition only (no glowing radial blobs) */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-px z-[3] bg-[#1E2534] pointer-events-none"
            />

            {/* Clean Top Brand Identity */}
            <div className="relative z-10 mx-auto max-w-4xl w-full text-center">
              <p className="font-display text-xs sm:text-sm font-semibold tracking-[0.26em] text-[#60A5FA] uppercase">
                Solution Your Key
              </p>
              <p className="mt-1.5 text-[11px] sm:text-sm text-slate-400 leading-snug max-w-[300px] sm:max-w-none mx-auto">
                Ahli Kunci · Servis Jam Tangan · Buka Brankas
                <span className="hidden sm:inline"> · Batam, Karimun &amp; Kepri</span>
              </p>
            </div>

            {/* Wide-Open Unobstructed Center Showcase for Real 3D Subjects */}
            <div className="flex-1 pointer-events-none" aria-hidden="true" />

            {/* Crisp Matte Control Dock + Contextual Mechanism Action Button */}
            <div className="relative z-10 mx-auto max-w-4xl w-full flex flex-col items-center gap-2.5">
              {inspectMode !== 'scroll' && activeInspect.actionOffLabel && (
                <button
                  type="button"
                  onClick={() => setActionActive((v) => !v)}
                  className="cta-cobalt inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {actionActive ? activeInspect.actionOnLabel : activeInspect.actionOffLabel}
                  </span>
                </button>
              )}

              <p className="text-[11px] sm:text-xs text-slate-300 text-center px-2 leading-snug min-h-[1.25rem]">
                {dynamicCaption}
              </p>

              <div className="w-full flex justify-center">
                <div
                  role="tablist"
                  aria-label="Kontrol inspeksi 3D LOCKNESIA"
                  className="bg-[#0C1017] border border-[#222B3C] rounded-lg p-1 inline-flex items-center justify-center gap-1 max-w-full"
                >
                  {INSPECT_OPTIONS.map((opt) => {
                    const active = inspectMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleModeChange(opt.id)}
                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crisp solid 2px scroll-progress hairline */}
              <div className="w-40 sm:w-56 h-[2px] bg-[#1E2534] overflow-hidden mt-0.5">
                <div
                  className="h-full bg-[#3B82F6] transition-[width] duration-75"
                  style={{ width: `${Math.round(heroProgress * 100)}%` }}
                />
              </div>

              <button
                type="button"
                onClick={() => scrollToSection('tentang')}
                className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <span>Scroll untuk info &amp; WhatsApp</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#60A5FA]" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. DEDICATED INTRO, DESCRIPTION & WHATSAPP CTA SECTION (Below Hero) */}
        <section
          id="tentang"
          className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-[#1E2534] bg-[#0B0E15]"
        >
          <div className="mx-auto max-w-4xl text-center">
            <div
              data-scroll-item
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#60A5FA] mb-5 tracking-wide will-change-transform"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Home Service Batam, Karimun &amp; Kepri</span>
            </div>

            <h1
              data-scroll-item
              className="font-display font-bold text-white leading-[1.06] tracking-tight mx-auto will-change-transform"
              style={{ fontSize: 'clamp(2.15rem, 5.2vw, 4.1rem)', textWrap: 'balance' }}
            >
              Ahli Kunci, Servis Jam Tangan &amp; Buka Brankas.
            </h1>

            <p
              data-scroll-item
              className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto will-change-transform"
            >
              Solusi presisi untuk kunci mobil/motor hilang total, duplikat smart key, servis &amp; ganti baterai jam tangan, hingga pembukaan brankas tanpa merusak bodi.
            </p>

            <div
              data-scroll-item
              className="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 max-w-md sm:max-w-none mx-auto will-change-transform"
            >
              <a
                href={WA_BASE}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-whatsapp inline-flex items-center justify-center gap-2.5 rounded-lg px-7 py-3.5 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span>Panggil via WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => scrollToSection('layanan')}
                className="glass-panel-subtle inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-200 hover:text-white hover:border-[#334155] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Jelajahi Layanan</span>
                <ArrowDown className="w-4 h-4 shrink-0 text-[#60A5FA]" />
              </button>
            </div>

            <div
              data-scroll-item
              className="mt-10 pt-6 border-t border-[#1E2534] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-400 will-change-transform"
            >
              <span>Solution Your Key</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Teknisi: Faisal Nurda</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="tabular-nums text-slate-200">WA 0822-6833-5518</span>
            </div>
          </div>
        </section>

        {/* 4. Section Teknologi & Anatomi */}
        <section
          id="teknologi-3d"
          className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#1E2534] bg-[#080A0F]"
        >
          <div className="mx-auto max-w-6xl">
            <div data-scroll-item className="max-w-2xl mb-12 will-change-transform">
              <p className="text-xs sm:text-sm font-medium text-[#60A5FA] mb-3 tracking-wide">
                Teknologi &amp; Keahlian
              </p>
              <h2
                className="font-display font-bold text-white tracking-tight"
                style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)', textWrap: 'balance' }}
              >
                Anatomi Smart Key &amp; Sistem Immobilizer Modern
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Setiap komponen remote ditangani menggunakan alat diagnostik modern untuk memastikan keamanan penuh kendaraan Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              <div
                data-scroll-card
                className="glass-panel rounded-xl p-6 sm:p-7 flex flex-col justify-between will-change-transform"
              >
                <div>
                  <div className="flex items-center gap-2.5 text-[#60A5FA] mb-4">
                    <Cpu className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-semibold tracking-wide">01 · Lapisan Inti PCB</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white leading-snug">
                    Chip Transponder &amp; Immobilizer
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                    Pemrograman ulang kode ECU, Smart Box, dan ID frekuensi 315/433 MHz dengan perangkat pemrograman resmi.
                  </p>
                </div>
              </div>

              <div
                data-scroll-card
                className="glass-panel rounded-xl p-6 sm:p-7 flex flex-col justify-between will-change-transform"
              >
                <div>
                  <div className="flex items-center gap-2.5 text-[#60A5FA] mb-4">
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-semibold tracking-wide">02 · Keamanan Penuh</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white leading-snug">
                    Reset &amp; Hapus Data Kunci Hilang
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                    Data remote lama dihapus permanen dari memori immobilizer sehingga kunci yang hilang tidak bisa menyalakan mesin.
                  </p>
                </div>
              </div>

              <div
                data-scroll-card
                className="glass-panel rounded-xl p-6 sm:p-7 flex flex-col justify-between will-change-transform"
              >
                <div>
                  <div className="flex items-center gap-2.5 text-[#60A5FA] mb-4">
                    <KeyRound className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-semibold tracking-wide">03 · Mekanik &amp; Laser Cut</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white leading-snug">
                    Pemotongan Kunci Darurat CNC Presisi
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                    Duplikasi alur bilah darurat laser maupun manual dengan akurasi mikron agar putaran silinder tetap halus dan awet.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Asymmetric Bento Grid Layanan Spesialis */}
        <section id="layanan" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#0B0E15] border-t border-[#1E2534]">
          <div className="mx-auto max-w-6xl">
            <div data-scroll-item className="max-w-2xl mb-12 will-change-transform">
              <p className="text-xs sm:text-sm font-medium text-[#60A5FA] mb-3 tracking-wide">
                Layanan Spesialis
              </p>
              <h2
                className="font-display font-bold text-white tracking-tight"
                style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)', textWrap: 'balance' }}
              >
                Penanganan Presisi Langsung di Lokasi Anda
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Dikerjakan langsung oleh Faisal Nurda dengan peralatan pemrograman kunci modern untuk mobil Jepang, Eropa, Amerika, hingga motor keyless.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div data-scroll-card className="md:col-span-7 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        01 · Layanan Darurat
                      </span>
                      <KeyRound className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Hilang Semua Kunci (All Key Lost)
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                      Tidak perlu biaya dan waktu derek mobil ke bengkel resmi. Teknisi kami hadir ke lokasi parkir, rumah, atau kantor untuk membuat kunci baru sekaligus memprogram ulang chip immobilizer dari nol.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-slate-300">
                      Tanpa derek · Data kunci lama dihapus aman
                    </span>
                    <a
                      href={`${WA_BASE}?text=${encodeURIComponent(
                        'Halo LOCKNESIA, saya butuh bantuan All Key Lost (hilang semua kunci).'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#60A5FA] hover:text-white transition-colors"
                    >
                      <span>Konsultasi cepat</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </TiltCard>
              </div>

              <div data-scroll-card className="md:col-span-5 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        02 · Cadangan &amp; Upgrade
                      </span>
                      <KeyRound className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                      Duplikat &amp; Upgrade Smart Key / Flip Key
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                      Tambah remote cadangan sebelum hilang total, ganti casing retak, atau ubah model kunci standar menjadi flip key modern yang ringkas dan elegan.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] text-xs sm:text-sm text-slate-300">
                    Kualitas original &amp; OEM teruji
                  </div>
                </TiltCard>
              </div>

              <div data-scroll-card className="md:col-span-5 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        03 · Tanpa Gores
                      </span>
                      <LockOpen className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                      Buka Pintu Mobil Terkunci Tanpa Merusak
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                      Kunci tertinggal di dalam kabin atau bagasi? Ditangani dengan teknik khusus (Lishi) tanpa congkel paksa, bebas gores cat maupun karet pintu.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-300">
                    <span>Diliput Otomotif Kompas</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  </div>
                </TiltCard>
              </div>

              <div data-scroll-card className="md:col-span-7 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        04 · Roda Dua Keyless
                      </span>
                      <Wrench className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Servis &amp; Duplikat Motor Keyless
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                      Pembacaan ulang barcode ID hilang, pendaftaran remote baru, hingga servis modul SCU untuk Vespa, NMAX, Aerox, PCX, Vario, ADV, Scoopy, dan berbagai motor keyless lainnya.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-slate-300">
                      Bisa baca ID SCU tanpa ganti modul baru
                    </span>
                    <a
                      href={`${WA_BASE}?text=${encodeURIComponent(
                        'Halo LOCKNESIA, saya mau servis/duplikat remote motor keyless.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#60A5FA] hover:text-white transition-colors"
                    >
                      <span>Tanya tipe motor</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </TiltCard>
              </div>

              <div data-scroll-card className="md:col-span-6 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        05 · Presisi Horologi
                      </span>
                      <Watch className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Servis &amp; Perbaikan Jam Tangan
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                      Ganti baterai jam analog &amp; digital, potong rantai atau pasang strap baru, penggantian kaca safir/crown &amp; sparepart, hingga servis mesin jam mati atau berembun.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-slate-300">
                      Baterai · Rantai · Sparepart · Mesin
                    </span>
                    <a
                      href={`${WA_BASE}?text=${encodeURIComponent(
                        'Halo LOCKNESIA, saya mau servis/ganti baterai jam tangan.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#60A5FA] hover:text-white transition-colors"
                    >
                      <span>Tanya servis jam</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </TiltCard>
              </div>

              <div data-scroll-card className="md:col-span-6 will-change-transform flex">
                <TiltCard className="w-full glass-panel rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-display text-sm font-semibold text-[#60A5FA] tabular-nums">
                        06 · Keamanan Berat
                      </span>
                      <Vault className="w-6 h-6 text-[#60A5FA]" />
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Buka &amp; Servis Brankas
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                      Penanganan brankas lupa kode kombinasi, kunci hilang atau macet, reset nomor rahasia, hingga perbaikan baut mekanis dan roda pengunci tanpa merusak bodi brankas.
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#1E2534] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-slate-300">
                      Buka brankas · Reset kode · Duplikat
                    </span>
                    <a
                      href={`${WA_BASE}?text=${encodeURIComponent(
                        'Halo LOCKNESIA, saya butuh bantuan buka/servis brankas.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#60A5FA] hover:text-white transition-colors"
                    >
                      <span>Konsultasi brankas</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </TiltCard>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Section Merek Kendaraan & Prosedur Aman */}
        <section
          id="merek"
          className="py-20 overflow-hidden bg-[#080A0F] border-t border-[#1E2534]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 mb-10">
            <div data-scroll-item className="flex flex-col md:flex-row md:items-end justify-between gap-4 will-change-transform">
              <div>
                <p className="text-xs sm:text-sm font-medium text-[#60A5FA] mb-2 tracking-wide">
                  Cakupan Merek
                </p>
                <h2
                  className="font-display font-bold text-white tracking-tight"
                  style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.65rem)', textWrap: 'balance' }}
                >
                  Melayani Mobil &amp; Motor Keyless Populer
                </h2>
              </div>
              <p className="text-sm text-slate-400 max-w-sm">
                Jepang, Korea, Eropa, Amerika, hingga motor matic &amp; skuter premium.
              </p>
            </div>
          </div>

          <div className="marquee-container relative py-3">
            <div className="marquee-track gap-4">
              {[...CAR_BRANDS, ...CAR_BRANDS].map((brand, i) => (
                <div
                  key={`${brand}-${i}`}
                  className="glass-panel-subtle rounded-lg px-6 py-3.5 text-sm sm:text-base font-display font-semibold text-white whitespace-nowrap shrink-0"
                >
                  {brand}
                </div>
              ))}
            </div>
          </div>

          <div className="marquee-container relative py-3 mt-1">
            <div className="marquee-track-reverse gap-4">
              {[...MOTO_BRANDS, ...MOTO_BRANDS].map((moto, i) => (
                <div
                  key={`${moto}-${i}`}
                  className="glass-panel-subtle rounded-lg px-5 py-3 text-xs sm:text-sm font-medium text-slate-300 whitespace-nowrap shrink-0"
                >
                  {moto}
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 mt-12">
            <div
              data-scroll-card
              className="bg-[#0E121A] border border-[#242D40] rounded-xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-4 will-change-transform"
            >
              <div className="w-11 h-11 rounded-lg bg-[#141A26] border border-[#283246] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5 text-[#60A5FA]" />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-base sm:text-lg font-bold text-white">
                  Prosedur Wajib: Verifikasi STNK &amp; KTP Pemilik Sah demi Keamanan Kendaraan Anda.
                </h3>
                <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                  Sebelum pembuatan kunci baru atau pembukaan pintu, teknisi kami memastikan kecocokan identitas pemilik kendaraan guna mencegah penyalahgunaan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Interactive WhatsApp Form */}
        <section
          id="estimasi"
          className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#1E2534] bg-[#0B0E15]"
        >
          <div className="mx-auto max-w-6xl">
            <div data-scroll-item className="max-w-2xl mb-10 will-change-transform">
              <p className="text-xs sm:text-sm font-medium text-[#60A5FA] mb-3 tracking-wide">
                Estimasi Cepat &amp; Pemanggilan Home Service
              </p>
              <h2
                className="font-display font-bold text-white tracking-tight"
                style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)', textWrap: 'balance' }}
              >
                Kirim Lokasi &amp; Kendala ke WhatsApp
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Isi detail singkat di bawah ini agar teknisi dapat langsung menyiapkan chip, remote, atau bilah kunci yang sesuai dengan kendaraan Anda.
              </p>
            </div>

            <div data-scroll-card className="will-change-transform">
              <WhatsAppForm />
            </div>
          </div>
        </section>
      </main>

      {/* 8. Minimalist Footer with Developer Credit (Maulana Ilham) */}
      <footer className="border-t border-[#1E2534] bg-[#06080C] px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-6xl flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <LocknesiaLogo />
              <p className="mt-2.5 text-sm text-slate-400 max-w-md">
                Solution Your Key — Ahli Kunci Mobil &amp; Motor, Servis Jam Tangan &amp; Buka Brankas Batam, Kepri. Teknisi: Faisal Nurda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
              <a
                href={WA_BASE}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Smartphone className="w-4 h-4 text-[#60A5FA]" />
                <span className="tabular-nums">0822-6833-5518</span>
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a
                href="https://instagram.com/faisal_nurdaa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#60A5FA]" />
                <span>@faisal_nurdaa</span>
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a
                href="https://facebook.com/iecall"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-[#60A5FA]" />
                <span>Faisal Nurda (@iecall)</span>
              </a>
            </div>
          </div>

          <div className="pt-6 border-t border-[#1E2534] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
            <p>© 2026 LOCKNESIA — Solution Your Key.</p>
            <p>
              Developed by{' '}
              <a
                href={WA_DEVELOPER}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 hover:text-white font-semibold underline decoration-slate-600 underline-offset-4 transition-colors"
              >
                Maulana Ilham (WA 0822-8709-4835)
              </a>
            </p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button — fades in smoothly ONLY after leaving the sticky Hero */}
      <a
        href={WA_BASE}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi LOCKNESIA via WhatsApp 0822-6833-5518"
        className={`cta-whatsapp fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-lg p-3.5 sm:px-5 sm:py-3 text-sm font-semibold transition-all duration-300 ${
          showFloatWa
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <MessageCircle className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp</span>
      </a>
    </div>
  );
}

export default App;
