import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { Check, Copy, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';

const ISSUES = [
  'Hilang Semua Kunci (All Key Lost)',
  'Duplikat Smart Key / Remote',
  'Upgrade Flip Key / Kunci Lipat',
  'Pintu Mobil Terkunci',
  'Servis Motor Keyless / Ganti Baterai',
];

const QUICK_AREAS = ['Batam Centre', 'Nagoya', 'Batu Aji', 'Sekupang', 'Tanjung Pinang', 'Karimun'];

export function WhatsAppForm() {
  const [vehicleType, setVehicleType] = useState<'Mobil' | 'Motor'>('Mobil');
  const [model, setModel] = useState('');
  const [issue, setIssue] = useState(ISSUES[0]);
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const structuredMessage = useMemo(() => {
    const cleanModel = model.trim() || '(Belum diisi)';
    const cleanLoc = location.trim() || '(Belum diisi)';
    return [
      'Halo LOCKNESIA (Faisal Nurda), saya butuh bantuan ahli kunci:',
      '',
      `• Jenis Kendaraan: ${vehicleType}`,
      `• Merek & Tipe: ${cleanModel}`,
      `• Kendala: ${issue}`,
      `• Lokasi: ${cleanLoc}`,
      '',
      'Saya siap menunjukkan STNK & KTP pemilik sah saat teknisi tiba. Mohon info estimasi biaya & waktu kedatangan. Terima kasih.',
    ].join('\n');
  }, [vehicleType, model, issue, location]);

  const waUrl = useMemo(
    () => `https://wa.me/6282268335518?text=${encodeURIComponent(structuredMessage)}`,
    [structuredMessage]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (model.trim().length < 2) {
      setError('Mohon isi merek dan tipe kendaraan Anda (contoh: Honda HR-V / Yamaha NMAX).');
      return;
    }
    if (location.trim().length < 3) {
      setError('Mohon isi lokasi Anda di Batam, Karimun, atau wilayah Kepri.');
      return;
    }
    setError(null);
    setSent(true);

    // Trigger anchor navigation cleanly instead of window.open
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(structuredMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Form Left Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5" noValidate>
          {/* Vehicle Type Segmented Control */}
          <div>
            <label className="block text-sm font-medium text-sky-100 mb-2">
              Jenis Kendaraan
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#03071E]/80 border border-sky-400/20">
              {(['Mobil', 'Motor'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicleType(type)}
                  className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    vehicleType === type
                      ? 'bg-[#0A24E8] text-white shadow-[0_0_20px_-4px_rgba(56,189,248,0.65)]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {type === 'Mobil' ? 'Mobil / SUV / MPV' : 'Motor Keyless'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vehicle-model" className="block text-sm font-medium text-sky-100 mb-2">
                Merek &amp; Tipe Kendaraan
              </label>
              <input
                id="vehicle-model"
                type="text"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={
                  vehicleType === 'Mobil' ? 'Contoh: Honda HR-V 2022' : 'Contoh: Yamaha NMAX / Vespa'
                }
                className="w-full rounded-xl bg-[#03071E]/85 border border-sky-400/25 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25 transition"
              />
            </div>

            <div>
              <label htmlFor="vehicle-issue" className="block text-sm font-medium text-sky-100 mb-2">
                Kendala Utama
              </label>
              <select
                id="vehicle-issue"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="w-full rounded-xl bg-[#03071E]/85 border border-sky-400/25 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25 transition"
              >
                {ISSUES.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#03071E] text-white">
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="vehicle-location" className="block text-sm font-medium text-sky-100 mb-2">
              Lokasi di Batam / Kepri
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#38BDF8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="vehicle-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Batam Centre, depan Mega Mall"
                className="w-full rounded-xl bg-[#03071E]/85 border border-sky-400/25 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25 transition"
              />
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2.5 text-xs text-slate-400">
              <span>Pilih cepat:</span>
              {QUICK_AREAS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => {
                    setLocation(area);
                    if (error) setError(null);
                  }}
                  className="text-sky-300/90 hover:text-sky-200 underline decoration-sky-400/30 underline-offset-4 cursor-pointer transition-colors"
                >
                  {area}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          {sent && !error && (
            <p className="text-sm text-emerald-200 bg-emerald-950/45 border border-emerald-400/30 rounded-xl px-4 py-2.5 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>
                Pesan siap dikirim ke WhatsApp Faisal Nurda (0822-6833-5518). Jika tab tidak terbuka otomatis, tekan{' '}
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-white"
                >
                  tautan WhatsApp ini
                </a>
                .
              </span>
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="submit"
              className="cta-whatsapp flex-1 min-w-0 inline-flex items-center justify-center gap-2 rounded-xl px-4 sm:px-6 py-3.5 text-sm font-bold text-white text-center leading-snug transition-all cursor-pointer overflow-hidden"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate sm:whitespace-normal">
                Kirim ke WhatsApp
                <span className="hidden sm:inline font-semibold opacity-95"> · 0822-6833-5518</span>
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-sky-100 border border-sky-400/30 bg-[#071440]/70 hover:bg-[#0c2164]/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Tersalin' : 'Salin Pesan'}</span>
            </button>
          </div>
        </form>

        {/* Live Structured WhatsApp Message Preview Right Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl bg-[#020617]/80 border border-sky-400/18 p-5">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-sky-400/15">
              <span className="text-xs font-semibold text-sky-300">Pratinjau Pesan WhatsApp</span>
              <span className="text-xs text-slate-400 tabular-nums">0822-6833-5518</span>
            </div>
            <pre className="font-sans text-[13px] leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
              {structuredMessage}
            </pre>
          </div>

          <div className="flex items-start gap-2.5 pt-3 border-t border-sky-400/15 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Siapkan STNK &amp; KTP pemilik sah saat teknisi tiba di lokasi untuk keamanan bersama.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
