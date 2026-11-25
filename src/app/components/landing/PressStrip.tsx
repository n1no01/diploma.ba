// Mediji koji su pisali o platformi. Dodajte href za Financa.ba i Cyber.ba kad imate link na članak.
const outlets: { name: string; href?: string }[] = [
  { name: 'Financa.ba', href: 'https://financa.ba/diploma-ba-domaca-platforma-za-provjeru-certifikata/' },
  { name: 'Cyber.ba', href: 'https://cyber.ba/diploma-ba-domaca-platforma-provjera-certifikata/' },
];

export default function PressStrip() {
  return (
    <section aria-label="Pisali o nama" className="w-full mt-20">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-400">Pisali o nama</p>
      <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 list-none p-0 m-0">
        {outlets.map((o) => (
          <li key={o.name}>
            {o.href ? (
              <a href={o.href} target="_blank" rel="noopener noreferrer" className="text-xl font-bold text-slate-400 hover:text-slate-700 transition">
                {o.name}
              </a>
            ) : (
              <span className="text-xl font-bold text-slate-400">{o.name}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
