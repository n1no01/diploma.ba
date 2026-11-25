const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const steps = [
  {
    title: 'Škola izdaje certifikat',
    text: 'Kroz web formu, CSV listu ili API. Polaznik dobije link i QR kod.',
    chip: 'Pojedinačno ili cijela grupa',
    tone: 'bg-blue-50 text-blue-600 border-blue-200',
    icon: <Icon><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" /></Icon>,
  },
  {
    title: 'Podaci ostaju kod nas',
    text: 'Ime, naziv i ostali podaci čuvaju se u našoj bazi. Nisu javni.',
    chip: 'Zaštićena baza podataka',
    tone: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    icon: <Icon><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></Icon>,
  },
  {
    title: 'Na blockchain ide samo otisak',
    text: 'Kriptografski otisak certifikata upisuje se na blockchain. Bez ličnih podataka.',
    chip: 'a1b2c3…e8f90',
    mono: true,
    tone: 'bg-violet-50 text-violet-600 border-violet-200',
    icon: <Icon><path d="M12 2l8 4.5v9L12 20l-8-4.5v-9L12 2zM12 11l8-4.5M12 11v9M12 11L4 6.5" /></Icon>,
  },
  {
    title: 'Provjera za nekoliko sekundi',
    text: 'Poslodavac skenira QR kod i vidi ko je izdao certifikat, kome i da li je važeći.',
    chip: 'Bez poziva školi',
    tone: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    icon: <Icon><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM8.5 12l2.5 2.5 4.5-5" /></Icon>,
  },
];

export default function FlowDiagram() {
  return (
    <section id="kako-radi-za-institucije" className="w-full mt-24 text-left scroll-mt-24">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Kako radi, korak po korak</h2>
        <p className="text-slate-600 text-sm mt-2">Od izdavanja do provjere. Lični podaci nikada ne idu na blockchain.</p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-0 list-none p-0 m-0">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex md:flex-col items-start md:items-center gap-4 md:gap-0 md:text-center md:px-3">
            {/* Ikona + spojnica prema sljedećem koraku */}
            <div className="relative flex md:w-full items-center md:justify-center shrink-0">
              <div
                className={`flow-icon relative z-10 w-16 h-16 rounded-2xl border flex items-center justify-center ${s.tone}`}
                style={{ ['--step' as string]: i }}
              >
                {s.icon}
                <span className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">{i + 1}</span>
              </div>
              {i < steps.length - 1 && (
                <div aria-hidden="true" className="hidden md:block absolute left-[calc(50%+2.5rem)] right-[calc(-50%+2.5rem)] top-1/2 -translate-y-1/2">
                  <div className="flow-line h-0.5 w-full bg-slate-200 rounded-full">
                    <span className="flow-dot" style={{ ['--step' as string]: i }} />
                  </div>
                </div>
              )}
            </div>

            <div className="md:mt-5 md:flex-1 flex flex-col md:items-center items-start">
              <h3 className="font-bold text-slate-900 text-base">{s.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5 mb-3 leading-relaxed">{s.text}</p>
              <span className={`inline-block mt-auto self-start md:self-center px-3 py-1 rounded-full bg-white border border-slate-200 text-xs text-slate-600 ${s.mono ? 'font-mono' : 'font-medium'}`}>
                {s.chip}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
