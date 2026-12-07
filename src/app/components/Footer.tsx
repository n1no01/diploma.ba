import Link from 'next/link';

const columns: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Platforma',
    links: [
      { href: '/verifikuj', label: 'Provjera certifikata' },
      { href: '/izdavanje', label: 'Za institucije' },
      { href: '/institucije', label: 'Registar institucija' },
      { href: '/docs', label: 'Dokumentacija' },
      { href: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'Pravno',
    links: [
      { href: '/politika-privatnosti', label: 'Politika privatnosti' },
      { href: '/uslovi-koristenja', label: 'Uslovi korištenja' },
      { href: '/ugovor-o-obradi-podataka', label: 'Obrada podataka' },
      { href: '/povjerenje', label: 'Povjerenje' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 bg-white/80 backdrop-blur-md py-10 mt-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          {/* Brend i kontakt */}
          <div className="col-span-2">
            <p className="font-bold text-slate-900">diploma.ba</p>
            <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed">
              Provjerljivi certifikati za škole i centre za obuku.
            </p>
            <div className="mt-4 flex flex-col gap-2 text-xs">
              <a href="mailto:info@diploma.ba" className="text-slate-600 hover:text-blue-600 transition font-medium">
                info@diploma.ba
              </a>
              <a
                href="https://www.linkedin.com/company/diploma-ba"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-slate-600 hover:text-blue-600 transition font-medium group"
                aria-label="LinkedIn"
              >
                <svg className="w-4 h-4 fill-slate-500 group-hover:fill-blue-600 transition" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>LinkedIn</span>
              </a>
            </div>
          </div>

          {/* Grupe linkova */}
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{col.title}</p>
              <ul className="mt-3 space-y-2 list-none p-0 m-0">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-xs text-slate-600 hover:text-slate-900 transition">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-10 pt-6 border-t border-slate-100 text-xs text-slate-500 text-center sm:text-left">
          © 2026 diploma.ba. Sva prava zadržana.
        </p>
      </div>
    </footer>
  );
}
