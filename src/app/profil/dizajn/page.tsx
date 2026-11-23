'use client';

import { useCallback, useEffect, useRef, useState, ChangeEvent } from 'react';
import Link from 'next/link';
import {
  BORDER_LABELS,
  BORDER_STYLES,
  DEFAULT_DESIGN,
  DEFAULT_INTRO_TEXT,
  MAX_SHAPES,
  PALETTES,
  SHAPES,
  SHAPE_LABELS,
  type BorderStyle,
  type CertificateDesign,
  type Shape,
} from '@/app/lib/certificateDesign';

type Msg = { type: 'ok' | 'err'; text: string } | null;

const inputCls =
  'w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition';
const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2';
const MAX_SIGNATURE_BYTES = 300 * 1024;

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {subtitle && <p className="text-slate-500 text-xs mt-1 leading-relaxed">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-11 h-11 rounded-xl border border-slate-200 bg-white cursor-pointer p-1"
      />
      <span className="text-sm text-slate-700">
        {label}
        <span className="block text-[11px] text-slate-400 font-mono">{value}</span>
      </span>
    </label>
  );
}

export default function DizajnCertifikataPage() {
  const [design, setDesign] = useState<CertificateDesign>(DEFAULT_DESIGN);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [authorized, setAuthorized] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const lastUrl = useRef('');

  const set = <K extends keyof CertificateDesign>(key: K, value: CertificateDesign[K]) =>
    setDesign((d) => ({ ...d, [key]: value }));

  // Učitavanje snimljenog dizajna
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/institution/certificate-design', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Greška pri učitavanju.');
        setDesign(data.design);
        setAuthorized(!!data.design.signatureImage);
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška pri učitavanju.' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Pregled: PDF sa probnim podacima, osvježava se kad se dizajn promijeni
  const refreshPreview = useCallback(async (d: CertificateDesign) => {
    setPreviewBusy(true);
    setPreviewError('');
    try {
      const res = await fetch('/api/institution/certificate-design/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design: d }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Greška pri generisanju pregleda.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
      lastUrl.current = url;
      setPreviewUrl(url);
    } catch (e) {
      setPreviewError(e instanceof Error ? e.message : 'Greška pri generisanju pregleda.');
    } finally {
      setPreviewBusy(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => refreshPreview(design), 700);
    return () => clearTimeout(t);
  }, [design, loading, refreshPreview]);

  useEffect(() => () => { if (lastUrl.current) URL.revokeObjectURL(lastUrl.current); }, []);

  const toggleShape = (s: Shape) => {
    setDesign((d) => {
      if (d.shapes.includes(s)) return { ...d, shapes: d.shapes.filter((x) => x !== s) };
      if (d.shapes.length >= MAX_SHAPES) return d;
      return { ...d, shapes: [...d.shapes, s] };
    });
  };

  const handleSignature = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMsg(null);
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setMsg({ type: 'err', text: 'Potpis mora biti PNG ili JPG.' });
      return;
    }
    if (file.size > MAX_SIGNATURE_BYTES) {
      setMsg({ type: 'err', text: 'Slika potpisa je prevelika. Maksimalna veličina je 300 KB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      set('signatureImage', String(reader.result));
      setAuthorized(false);
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    setMsg(null);
    if (design.signatureImage && !authorized) {
      setMsg({ type: 'err', text: 'Potvrdite da imate ovlaštenje za korištenje potpisa na certifikatima.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/institution/certificate-design', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri snimanju.');
      setDesign(data.design);
      setMsg({ type: 'ok', text: 'Dizajn je sačuvan. Primjenjuje se na sve PDF certifikate vaše ustanove.' });
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška pri snimanju.' });
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!confirm('Vratiti zadani izgled certifikata? Vaše postavke dizajna bit će obrisane.')) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/institution/certificate-design', { method: 'DELETE' });
      if (!res.ok) throw new Error('Greška pri vraćanju zadanog izgleda.');
      setDesign(DEFAULT_DESIGN);
      setAuthorized(false);
      setMsg({ type: 'ok', text: 'Vraćen je zadani izgled.' });
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">Učitavanje…</main>;
  }

  return (
    <main className="px-6 py-10">
      <div className="max-w-6xl mx-auto">
        <Link href="/profil" className="text-xs font-semibold text-blue-600 hover:underline">← Nazad na profil</Link>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-2">Dizajn certifikata</h1>
        <p className="text-slate-500 text-xs mt-1">
          Prilagodite izgled PDF certifikata svoje ustanove. Logo se uređuje na stranici Profil.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-6 items-start">
          <div className="lg:col-span-2 space-y-5">
            <Card title="Boje" subtitle="Izaberite gotovu paletu ili podesite vlastite boje.">
              <div className="flex flex-wrap gap-2 mb-4">
                {PALETTES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    title={p.name}
                    onClick={() => setDesign((d) => ({ ...d, primaryColor: p.primary, accentColor: p.accent, paperColor: p.paper }))}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-blue-500 text-xs text-slate-600 cursor-pointer bg-white"
                  >
                    <span className="w-4 h-4 rounded-full" style={{ background: p.primary }} />
                    <span className="w-4 h-4 rounded-full -ml-2.5 border border-white" style={{ background: p.accent }} />
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                <ColorField label="Glavna boja (naslovi, ime polaznika)" value={design.primaryColor} onChange={(v) => set('primaryColor', v)} />
                <ColorField label="Boja akcenta (naziv ustanove, oblici)" value={design.accentColor} onChange={(v) => set('accentColor', v)} />
                <ColorField label="Boja papira" value={design.paperColor} onChange={(v) => set('paperColor', v)} />
              </div>
            </Card>

            <Card title="Okvir i oblici" subtitle={`Okvir i do ${MAX_SHAPES} oblika u pozadini (krugovi, linije, valovi...).`}>
              <label className={labelCls}>Okvir</label>
              <select value={design.border} onChange={(e) => set('border', e.target.value as BorderStyle)} className={inputCls}>
                {BORDER_STYLES.map((b) => (
                  <option key={b} value={b}>{BORDER_LABELS[b]}</option>
                ))}
              </select>
              <label className={`${labelCls} mt-4`}>Oblici u pozadini</label>
              <div className="grid grid-cols-2 gap-2">
                {SHAPES.map((s) => {
                  const on = design.shapes.includes(s);
                  const disabled = !on && design.shapes.length >= MAX_SHAPES;
                  return (
                    <label
                      key={s}
                      className={`flex items-center gap-2 text-sm px-3 py-2 rounded-xl border cursor-pointer ${
                        on ? 'border-blue-500 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
                      } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggleShape(s)} />
                      {SHAPE_LABELS[s]}
                    </label>
                  );
                })}
              </div>
            </Card>

            <Card title="Tekst">
              <label className={labelCls}>Uvodna rečenica (iznad imena polaznika)</label>
              <input
                value={design.introText}
                maxLength={90}
                placeholder={DEFAULT_INTRO_TEXT}
                onChange={(e) => set('introText', e.target.value)}
                className={inputCls}
              />
              <p className="text-[11px] text-slate-400 mt-1">Ostavite prazno za zadani tekst.</p>
            </Card>

            <Card
              title="Potpis nadležne osobe"
              subtitle="Npr. direktor ili voditelj ustanove. Najbolje radi PNG s prozirnom pozadinom (najviše 300 KB)."
            >
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className={labelCls}>Ime i prezime</label>
                  <input value={design.signerName} maxLength={36} onChange={(e) => set('signerName', e.target.value)} className={inputCls} placeholder="npr. Marko Marković" />
                </div>
                <div>
                  <label className={labelCls}>Funkcija</label>
                  <input value={design.signerTitle} maxLength={48} onChange={(e) => set('signerTitle', e.target.value)} className={inputCls} placeholder="npr. Direktor" />
                </div>
                <div>
                  <label className={labelCls}>Slika potpisa</label>
                  {design.signatureImage && (
                    <div className="mb-2 h-16 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={design.signatureImage} alt="Potpis" className="max-h-full max-w-full object-contain" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/png, image/jpeg"
                    onChange={handleSignature}
                    className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {design.signatureImage && (
                    <>
                      <button
                        type="button"
                        onClick={() => { set('signatureImage', ''); setAuthorized(false); }}
                        className="mt-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition border border-rose-200 cursor-pointer"
                      >
                        Ukloni potpis
                      </button>
                      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600 leading-relaxed cursor-pointer">
                        <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} className="mt-0.5" />
                        Potvrđujem da osoba čiji je potpis ovlašćuje ustanovu da ga koristi na izdatim certifikatima.
                      </label>
                    </>
                  )}
                </div>
              </div>
            </Card>

            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="px-6 py-3 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white text-sm transition cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Snimam…' : 'Sačuvaj dizajn'}
              </button>
              <button
                type="button"
                onClick={reset}
                disabled={saving}
                className="px-5 py-3 rounded-xl font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm transition cursor-pointer disabled:opacity-50"
              >
                Vrati zadani izgled
              </button>
            </div>
            {msg && (
              <p className={`text-xs p-3 rounded-xl border font-medium ${msg.type === 'ok' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-600 bg-rose-50 border-rose-200'}`}>
                {msg.text}
              </p>
            )}
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Dizajn mijenja samo izgled PDF-a. Podaci i hash certifikata se ne mijenjaju, a promjena važi i za ranije izdate certifikate pri sljedećem preuzimanju PDF-a.
            </p>
          </div>

          <div className="lg:col-span-3 lg:sticky lg:top-6">
            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Pregled</h2>
                <span className="text-[11px] text-slate-400">{previewBusy ? 'Osvježavam…' : 'Probni podaci'}</span>
              </div>
              {previewError ? (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl">{previewError}</p>
              ) : previewUrl ? (
                <>
                  <iframe
                    src={`${previewUrl}#toolbar=0&navpanes=0&view=Fit`}
                    title="Pregled certifikata"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50"
                    style={{ aspectRatio: '1.414 / 1', minHeight: 320 }}
                  />
                  <a href={previewUrl} target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs font-semibold text-blue-600 hover:underline">
                    Otvori pregled u novom prozoru
                  </a>
                </>
              ) : (
                <p className="text-xs text-slate-400">Priprema pregleda…</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
