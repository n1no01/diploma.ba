const slides = [
  { src: '/landing/certifikat-0.webp', title: 'Zadani izgled', text: 'Čist i neutralan, bez ikakvog podešavanja.' },
  { src: '/landing/certifikat-1.webp', title: 'Bordo', text: 'Debeli okvir, krugovi i tačkice u pozadini.' },
  { src: '/landing/certifikat-2.webp', title: 'Zlatna', text: 'Valovi i trouglovi u uglovima, potpis direktora.' },
  { src: '/landing/certifikat-3.webp', title: 'Zelena', text: 'Trake i dijagonalne linije.' },
];

const options = ['Vlastite boje ili gotove palete', 'Okvir i oblici u pozadini', 'Potpis nadležne osobe', 'Vlastita uvodna rečenica', 'Pregled uživo prije snimanja'];

export default function DesignGallery() {
  return (
    <section id="dizajn" className="w-full mt-24 text-left scroll-mt-24">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-3.5 py-1 rounded-full">Novo</span>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mt-4">Certifikat u dizajnu vaše ustanove</h2>
        <p className="text-slate-600 text-sm mt-2">Svaka ustanova može prilagoditi izgled svog certifikata. Ako ništa ne podesite, ostaje zadani izgled.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-center">
        <div className="lg:col-span-3 gallery-wrap pb-16">
          <div className="gallery-frame relative w-full rounded-2xl shadow-xl shadow-slate-900/10 ring-1 ring-slate-200 bg-white" style={{ aspectRatio: '1400 / 990' }}>
            {slides.map((s, i) => (
              <figure key={s.src} className="gallery-slide m-0" style={{ ['--i' as string]: i }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={`Primjer certifikata: ${s.title}`} width={1400} height={990} loading="lazy" className="block w-full h-auto rounded-2xl" />
                <figcaption className="gallery-caption">
                  <strong className="text-slate-900 text-sm">{s.title}</strong>
                  <span className="block text-xs text-slate-500">{s.text}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <ul className="lg:col-span-2 list-none p-0 m-0 space-y-3">
          {options.map((o) => (
            <li key={o} className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-2xs">
              <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center text-xs font-bold shrink-0">✓</span>
              <span className="text-sm text-slate-700 font-medium">{o}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
