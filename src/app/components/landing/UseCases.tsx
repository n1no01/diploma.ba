const cases = [
  {
    icon: '📄 + 📱',
    title: 'Uporedo s papirnim',
    text: 'I dalje izdajete papirne certifikate, a uz svaki izdate i digitalni zapis. Na papir stavite QR kod ili kod za provjeru, pa svako može provjeriti da je papir stvaran.',
  },
  {
    icon: '📱',
    title: 'Samo digitalno',
    text: 'Certifikat se izdaje kao PDF s QR kodom i šalje polazniku na e-mail ili kao link. Bez štampanja i bez slanja poštom.',
  },
  {
    icon: '🖨️',
    title: 'Digitalno za štampu',
    text: 'Izdate digitalni certifikat i odštampate PDF. Papirni primjerak ima isti QR kod i provjerava se na isti način.',
  },
];

export default function UseCases() {
  return (
    <section id="nacini-koristenja" className="w-full mt-24 text-left scroll-mt-24">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Ne morate prestati štampati</h2>
        <p className="text-slate-600 text-sm mt-2">Tri načina korištenja, birate onaj koji vam odgovara.</p>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 list-none p-0 m-0">
        {cases.map((c) => (
          <li key={c.title} className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm">
            <div className="text-2xl mb-4" aria-hidden="true">{c.icon}</div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{c.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{c.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">
        Blockchain dokazuje da je ustanova upisala ovaj zapis, da se podaci nisu mijenjali i da certifikat nije poništen. Zato papirni certifikat treba imati QR kod ili kod za provjeru.
      </p>
    </section>
  );
}
