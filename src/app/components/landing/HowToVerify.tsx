// Tri scene provjere certifikata u jednom prikazu (čisti CSS, ciklus 18s, 6s po sceni)
const steps = [
  { n: '01', title: 'Otvori link iz maila', text: 'Polaznik dobija verifikacijski link u e-mailu i može ga proslijediti poslodavcu.' },
  { n: '02', title: 'Ili zalijepi kod', text: 'Ako nemaš link, upiši kod certifikata na stranici Provjera. Registracija nije potrebna.' },
  { n: '03', title: 'Odmah vidiš rezultat', text: 'Vidiš ko je izdao certifikat, kome, kada i da li je još važeći.' },
];

const frame = 'absolute inset-0 flex items-center justify-center p-4 sm:p-8';

export default function HowToVerify() {
  return (
    <section id="kako-radi" className="w-full mt-24 text-left scroll-mt-24">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Kako provjeriti certifikat u 3 koraka</h2>
        <p className="text-slate-600 text-sm mt-2">Svaki certifikat ima jedinstveni kod. Nema pretrage po imenu, podaci se vide samo uz taj kod.</p>
      </div>

      {/* Pozornica sa tri scene */}
      <div aria-hidden="true" className="how-stage relative max-w-2xl mx-auto h-[320px] sm:h-[340px] rounded-3xl bg-gradient-to-br from-slate-100 to-blue-50 border border-slate-200 shadow-xl shadow-slate-900/5 overflow-hidden">
        {/* Scena 1: e-mail */}
        <div className="how-scene" style={{ ['--i' as string]: 0 }}>
          <div className={frame}>
            <div className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-5 text-left">
              <p className="text-[11px] text-slate-400">Od: <span className="text-slate-600 font-medium">Škola stranih jezika Primjer</span></p>
              <p className="text-sm font-bold text-slate-900 mt-1">Vaš certifikat: Engleski jezik B2</p>
              <p className="text-xs text-slate-500 mt-3 leading-relaxed">Poštovana Ana, vaš certifikat je izdat. Kliknite ispod da ga otvorite i proslijedite poslodavcu.</p>
              <span className="how-press inline-block mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Provjeri certifikat</span>
              <svg className="how-cursor" width="22" height="22" viewBox="0 0 24 24" fill="#0f172a" stroke="#fff" strokeWidth="1.5">
                <path d="M5 3l14 8-6 2-3 6L5 3z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Scena 2: upis koda */}
        <div className="how-scene" style={{ ['--i' as string]: 1 }}>
          <div className={frame}>
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-5 text-left">
              <p className="text-sm font-bold text-slate-900">Provjera certifikata</p>
              <p className="text-xs text-slate-500 mt-1">Upiši kod sa certifikata</p>
              <div className="mt-4 flex items-center gap-2">
                <div className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border-2 border-blue-500 bg-white font-mono text-xs sm:text-sm text-slate-900">
                  <span className="how-typed" style={{ ['--i' as string]: 1 }}>a1b2c3d4e5f60718293a</span>
                  <span className="how-caret" />
                </div>
                <span className="px-3 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">Provjeri</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-3">Registracija nije potrebna.</p>
            </div>
          </div>
        </div>

        {/* Scena 3: rezultat */}
        <div className="how-scene" style={{ ['--i' as string]: 2 }}>
          <div className={frame}>
            <div className="how-result-pop w-full max-w-md rounded-2xl bg-white border border-emerald-200 shadow-lg shadow-emerald-900/10 p-5 text-left">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500 text-white text-sm font-bold">✓</span>
                <span className="font-bold text-emerald-700">Certifikat je važeći</span>
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
                <dt className="text-slate-400">Polaznik</dt><dd className="text-slate-900 font-semibold">Ana Horvat</dd>
                <dt className="text-slate-400">Certifikat</dt><dd className="text-slate-900 font-semibold">Engleski jezik B2</dd>
                <dt className="text-slate-400">Izdao</dt><dd className="text-slate-900 font-semibold">Škola stranih jezika Primjer</dd>
                <dt className="text-slate-400">Datum</dt><dd className="text-slate-900 font-semibold">23. 11. 2026.</dd>
              </dl>
              <p className="mt-4 inline-block px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-[11px] font-semibold">Otisak potvrđen na blockchainu</p>
              <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Primjer prikaza</p>
            </div>
          </div>
        </div>
      </div>

      {/* Koraci (uvijek vidljiv tekst), aktivni se naglašava u ritmu animacije */}
      <ol className="max-w-2xl mx-auto mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 list-none p-0 m-0">
        {steps.map((s, i) => (
          <li key={s.n} className="how-step rounded-2xl p-5" style={{ ['--i' as string]: i }}>
            <span className="text-blue-600 font-bold text-base">{s.n}. {s.title}</span>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
