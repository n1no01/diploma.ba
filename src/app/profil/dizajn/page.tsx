'use client';

import { useCallback, useEffect, useRef, useState, ChangeEvent } from 'react';
import Link from 'next/link';
import {
  BORDER_LABELS,
  BORDER_STYLES,
  DEFAULT_DESIGN,
  DEFAULT_INTRO_TEXT,
  MAX_BACKGROUND_CHARS,
  MAX_BACKGROUND_FADE,
  MAX_PROGRAM_DESIGNS,
  MAX_PROGRAM_NAME,
  MAX_SHAPES,
  ORIENTATIONS,
  ORIENTATION_LABELS,
  PALETTES,
  SHAPES,
  SHAPE_LABELS,
  normalizeProgramName,
  sameProgram,
  type BorderStyle,
  type CertificateDesign,
  type Shape,
} from '@/app/lib/certificateDesign';

type Msg = { type: 'ok' | 'err'; text: string } | null;

const inputCls =
  'w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition';
const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2';
const MAX_SIGNATURE_BYTES = 300 * 1024;
const MAX_BACKGROUND_SOURCE_BYTES = 15 * 1024 * 1024; // originalna slika prije smanjivanja
const BACKGROUND_LONG_SIDE = 1800; // px, dovoljno za A4 uz ~150 dpi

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

// Učita sliku, smanji je (duža strana najviše BACKGROUND_LONG_SIDE px) i vrati JPEG data URL u dozvoljenoj veličini.
async function prepareBackground(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Slika se ne može učitati.'));
      el.src = url;
    });
    let scale = Math.min(1, BACKGROUND_LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Obrada slike nije podržana u ovom pregledniku.');
      ctx.fillStyle = '#ffffff'; // PNG s prozirnošću dobije bijelu pozadinu
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const q of [0.85, 0.78, 0.7, 0.62, 0.55]) {
        const out = canvas.toDataURL('image/jpeg', q);
        if (out.length <= MAX_BACKGROUND_CHARS - 20_000) return out;
      }
      scale *= 0.8;
    }
    throw new Error('Slika je presložena za smanjivanje. Pokušajte s jednostavnijom slikom.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function DizajnCertifikataPage() {
  const [design, setDesign] = useState<CertificateDesign>(DEFAULT_DESIGN);
  const [program, setProgram] = useState<string | null>(null); // null = zadani dizajn
  const [programs, setPrograms] = useState<string[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [programIsCustom, setProgramIsCustom] = useState(false);
  const [newProgram, setNewProgram] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bgBusy, setBgBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [authorized, setAuthorized] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const lastUrl = useRef('');
  const saved = useRef('');

  const snapshot = (d: CertificateDesign, p: string | null) => JSON.stringify({ d, p });
  const isDirty = () => snapshot(design, program) !== saved.current;

  const set = <K extends keyof CertificateDesign>(key: K, value: CertificateDesign[K]) =>
    setDesign((d) => ({ ...d, [key]: value }));

  const applyLoaded = (d: CertificateDesign, p: string | null, custom: boolean) => {
    setDesign(d);
    setProgram(p);
    setProgramIsCustom(custom);
    setAuthorized(!!d.signatureImage);
    saved.current = snapshot(d, p);
  };

  // Učitavanje: zadani dizajn, programi s posebnim dizajnom i prijedlozi
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/institution/certificate-design', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Greška pri učitavanju.');
        setPrograms(data.programs ?? []);
        setSuggested(data.suggested ?? []);
        applyLoaded(data.design, null, true);
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška pri učitavanju.' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Pregled: PDF sa probnim podacima, osvježava se kad se dizajn promijeni
  const refreshPreview = useCallback(async (d: CertificateDesign, p: string | null) => {
    setPreviewBusy(true);
    setPreviewError('');
    try {
      const res = await fetch('/api/institution/certificate-design/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design: d, program: p }),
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
    const t = setTimeout(() => refreshPreview(design, program), 700);
    return () => clearTimeout(t);
  }, [design, program, loading, refreshPreview]);

  useEffect(() => () => { if (lastUrl.current) URL.revokeObjectURL(lastUrl.current); }, []);

  const confirmDiscard = () => !isDirty() || confirm('Imate nesačuvane izmjene. Odbaciti ih?');

  // Izbor programa za uređivanje (null = zadani dizajn)
  const selectProgram = async (name: string | null) => {
    if (name === program) return;
    if (!confirmDiscard()) return;
    setMsg(null);
    try {
      const url = name
        ? `/api/institution/certificate-design?program=${encodeURIComponent(name)}`
        : '/api/institution/certificate-design';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri učitavanju.');
      applyLoaded(data.design, name, name ? !!data.isCustom : true);
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška pri učitavanju.' });
    }
  };

  const addProgram = async () => {
    const name = normalizeProgramName(newProgram);
    if (!name) return;
    const existing = programs.find((p) => sameProgram(p, name));
    setNewProgram('');
    if (existing) return selectProgram(existing);
    if (programs.length >= MAX_PROGRAM_DESIGNS) {
      setMsg({ type: 'err', text: `Najviše ${MAX_PROGRAM_DESIGNS} posebnih dizajna. Uklonite neki da dodate novi.` });
      return;
    }
    await selectProgram(name);
  };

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

  const handleBackground = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMsg(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMsg({ type: 'err', text: 'Pozadina mora biti PNG, JPG ili WebP slika.' });
      return;
    }
    if (file.size > MAX_BACKGROUND_SOURCE_BYTES) {
      setMsg({ type: 'err', text: 'Slika je prevelika. Maksimalna veličina je 15 MB.' });
      return;
    }
    setBgBusy(true);
    try {
      const dataUrl = await prepareBackground(file);
      setDesign((d) => ({ ...d, backgroundImage: dataUrl, backgroundFade: d.backgroundFade || 0, shapes: [] }));
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Greška pri obradi slike.' });
    } finally {
      setBgBusy(false);
    }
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
        body: JSON.stringify({ design, program }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri snimanju.');
      applyLoaded(data.design, program, true);
      if (program) {
        setPrograms((list) => (list.some((p) => sameProgram(p, program)) ? list : [...list, program].sort((a, b) => a.localeCompare(b, 'bs'))));
        setSuggested((list) => list.filter((t) => !sameProgram(t, program)));
        setMsg({ type: 'ok', text: `Dizajn je sačuvan za program "${program}". Primjenjuje se na sve certifikate te vrste.` });
      } else {
        setMsg({ type: 'ok', text: 'Zadani dizajn je sačuvan. Primjenjuje se na sve programe koji nemaju poseban dizajn.' });
      }
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška pri snimanju.' });
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    const question = program
      ? `Ukloniti poseban dizajn za program "${program}"? Program će koristiti zadani dizajn ustanove.`
      : 'Vratiti zadani izgled certifikata? Vaše postavke zadanog dizajna bit će obrisane.';
    if (!confirm(question)) return;
    setSaving(true);
    setMsg(null);
    try {
      const url = program
        ? `/api/institution/certificate-design?program=${encodeURIComponent(program)}`
        : '/api/institution/certificate-design';
      const res = await fetch(url, { method: 'DELETE' });
      if (!res.ok) throw new Error('Greška pri vraćanju zadanog izgleda.');
      if (program) {
        setPrograms((list) => list.filter((p) => !sameProgram(p, program)));
        const back = await fetch('/api/institution/certificate-design', { cache: 'no-store' });
        const data = await back.json();
        if (back.ok) {
          applyLoaded(data.design, null, true);
          setSuggested(data.suggested ?? []);
        }
        setMsg({ type: 'ok', text: 'Poseban dizajn je uklonjen. Program koristi zadani dizajn.' });
      } else {
        applyLoaded({ ...DEFAULT_DESIGN }, null, true);
        setMsg({ type: 'ok', text: 'Vraćen je zadani izgled.' });
      }
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Greška.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">Učitavanje…</main>;
  }

  const portrait = design.orientation === 'portrait';
  const hasBackground = !!design.backgroundImage;
  const programOptions = program && !programs.some((p) => sameProgram(p, program)) ? [...programs, program] : programs;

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
            <Card
              title="Za koji program"
              subtitle="Svaki program (vrsta certifikata) može imati svoj dizajn. Programi bez posebnog dizajna koriste zadani."
            >
              <label className={labelCls}>Uređujete</label>
              <select
                value={program ?? ''}
                onChange={(e) => selectProgram(e.target.value || null)}
                className={inputCls}
              >
                <option value="">Zadani dizajn (svi ostali programi)</option>
                {programOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}{programs.some((x) => sameProgram(x, p)) ? '' : ' (novi)'}
                  </option>
                ))}
              </select>
              {program && !programIsCustom && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-3 leading-relaxed">
                  Ovaj program još koristi zadani dizajn. Podesite izgled i sačuvajte da dobije svoj.
                </p>
              )}

              <label className={`${labelCls} mt-4`}>Dodaj dizajn za program</label>
              <div className="flex gap-2">
                <input
                  value={newProgram}
                  list="program-suggestions"
                  maxLength={MAX_PROGRAM_NAME}
                  onChange={(e) => setNewProgram(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addProgram(); } }}
                  placeholder="npr. Web dizajn"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={addProgram}
                  disabled={!normalizeProgramName(newProgram)}
                  className="shrink-0 px-4 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold transition cursor-pointer disabled:opacity-40"
                >
                  Dodaj
                </button>
              </div>
              <datalist id="program-suggestions">
                {suggested.map((t) => <option key={t} value={t} />)}
              </datalist>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Upišite naziv tačno kao što ga biramo pri izdavanju (velika i mala slova nisu bitna). Prijedlozi su programi za koje ste već izdavali certifikate.
              </p>
            </Card>

            <Card title="Format" subtitle="Format A4 stranice za ovaj dizajn.">
              <div className="grid grid-cols-2 gap-2">
                {ORIENTATIONS.map((o) => {
                  const on = design.orientation === o;
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => set('orientation', o)}
                      className={`flex flex-col items-center gap-2 px-3 py-3 rounded-xl border text-sm cursor-pointer ${
                        on ? 'border-blue-500 bg-blue-50 text-blue-800 font-semibold' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`block border-2 rounded-sm ${on ? 'border-blue-500' : 'border-slate-300'}`}
                        style={o === 'landscape' ? { width: 38, height: 27 } : { width: 27, height: 38 }}
                      />
                      {ORIENTATION_LABELS[o]}
                    </button>
                  );
                })}
              </div>
            </Card>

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

            <Card
              title="Pozadinska slika"
              subtitle="Vlastita pozadina preko cijele stranice (npr. dizajn vaše ustanove). Slika se automatski smanjuje i prilagođava formatu."
            >
              {hasBackground && (
                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center" style={{ height: 110 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={design.backgroundImage} alt="Pozadina" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleBackground}
                disabled={bgBusy}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer disabled:opacity-50"
              />
              {bgBusy && <p className="text-[11px] text-slate-500 mt-2">Obrađujem sliku…</p>}
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Preporuka: slika u omjeru A4 ({portrait ? 'vertikalna' : 'horizontalna'}), bez teksta u sredini. Ostavite prostor za naziv, ime polaznika i QR kod u donjem dijelu.
              </p>
              {hasBackground && (
                <>
                  <label className={`${labelCls} mt-4`}>
                    Posvjetljenje pozadine <span className="text-slate-400 font-normal normal-case">({design.backgroundFade}%)</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={MAX_BACKGROUND_FADE}
                    step={5}
                    value={design.backgroundFade}
                    onChange={(e) => set('backgroundFade', Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Posvijetli sliku bojom papira da se tekst bolje čita. Oblici u pozadini se ne koriste uz sliku.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDesign((d) => ({ ...d, backgroundImage: '', backgroundFade: 0 }))}
                    className="mt-3 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition border border-rose-200 cursor-pointer"
                  >
                    Ukloni pozadinu
                  </button>
                </>
              )}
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
                disabled={saving || bgBusy}
                className="px-6 py-3 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white text-sm transition cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Snimam…' : program ? `Sačuvaj dizajn za "${program.length > 24 ? program.slice(0, 24) + '…' : program}"` : 'Sačuvaj dizajn'}
              </button>
              <button
                type="button"
                onClick={reset}
                disabled={saving || (!!program && !programIsCustom)}
                className="px-5 py-3 rounded-xl font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm transition cursor-pointer disabled:opacity-50"
              >
                {program ? 'Ukloni poseban dizajn' : 'Vrati zadani izgled'}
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
                <h2 className="text-sm font-bold text-slate-900">
                  Pregled{program ? `: ${program}` : ''}
                </h2>
                <span className="text-[11px] text-slate-400">{previewBusy ? 'Osvježavam…' : 'Probni podaci'}</span>
              </div>
              {previewError ? (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl">{previewError}</p>
              ) : previewUrl ? (
                <>
                  <iframe
                    src={`${previewUrl}#toolbar=0&navpanes=0&view=Fit`}
                    title="Pregled certifikata"
                    className="block mx-auto rounded-xl border border-slate-200 bg-slate-50"
                    style={
                      portrait
                        ? { height: '78vh', minHeight: 420, aspectRatio: '1 / 1.414', maxWidth: '100%' }
                        : { width: '100%', aspectRatio: '1.414 / 1', minHeight: 320 }
                    }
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
