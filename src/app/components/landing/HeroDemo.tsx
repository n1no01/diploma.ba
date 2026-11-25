// Animirana demonstracija provjere: skeniranje QR koda na certifikatu i prikaz rezultata (čisti CSS)
export default function HeroDemo() {
  return (
    <div className="relative w-full max-w-3xl mx-auto mt-16">
      <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-slate-900/15 ring-1 ring-slate-200 bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/certifikat-0.webp"
          alt="Primjer certifikata s QR kodom za provjeru"
          width={1400}
          height={990}
          className="block w-full h-auto"
          fetchPriority="high"
        />
        {/* Okvir za skeniranje preko QR koda (pozicija odgovara QR kodu na slici) */}
        <div
          aria-hidden="true"
          className="demo-scanbox absolute rounded-md ring-2 ring-emerald-500/80 overflow-hidden"
          style={{ left: '83.4%', top: '68.1%', width: '8.9%', aspectRatio: '1 / 1' }}
        >
          <span className="demo-scanline" />
        </div>
      </div>

      {/* Rezultat provjere */}
      <div
        aria-hidden="true"
        className="demo-result absolute left-[3%] bottom-[-5%] w-[62%] sm:w-[52%] rounded-2xl bg-white border border-emerald-200 shadow-xl shadow-emerald-900/10 p-3 sm:p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-emerald-500 text-white text-xs sm:text-sm font-bold">✓</span>
          <span className="font-bold text-emerald-700 text-xs sm:text-base">Certifikat je važeći</span>
        </div>
        <p className="mt-2 text-[10px] sm:text-xs text-slate-600 leading-snug">
          <strong className="text-slate-900">Ana Horvat</strong> · Engleski jezik B2
          <br />
          Izdao: Škola stranih jezika Primjer
          <br />
          Otisak potvrđen na blockchainu
        </p>
        <p className="mt-1.5 text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Primjer prikaza</p>
      </div>

      <p className="sr-only">
        Demonstracija: provjera se radi skeniranjem QR koda na certifikatu, a rezultat se prikaže u nekoliko sekundi.
      </p>
    </div>
  );
}
