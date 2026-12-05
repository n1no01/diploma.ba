import type { Metadata } from 'next';
import Link from 'next/link';
import LegalLayout, { Section, P, UL, B, Val } from '@/app/components/LegalLayout';
import { COMPANY, LEGAL_UPDATED_TEXT, SUBPROCESSORS } from '@/app/lib/legal';

export const metadata: Metadata = {
  title: 'Politika privatnosti',
  description:
    'Koje lične podatke diploma.ba obrađuje, zašto, na kojoj osnovi, koliko dugo ih čuva, ko ih vidi i kako ostvarujete svoja prava.',
};

const TOC = [
  { id: 'uvod', title: 'Ko smo i naše uloge' },
  { id: 'podaci', title: 'Podaci koje obrađujemo' },
  { id: 'provjera', title: 'Javna provjera certifikata' },
  { id: 'blockchain', title: 'Blockchain i privatnost' },
  { id: 'primaoci', title: 'Ko ima pristup podacima' },
  { id: 'cuvanje', title: 'Koliko dugo čuvamo podatke' },
  { id: 'sigurnost', title: 'Sigurnost podataka' },
  { id: 'prava', title: 'Vaša prava' },
  { id: 'obaveznost', title: 'Da li je davanje podataka obavezno' },
  { id: 'kolacici', title: 'Kolačići' },
  { id: 'izmjene', title: 'Izmjene i kontakt' },
];

const th = 'text-left text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50 px-3 py-2 border border-slate-200';
const td = 'align-top text-sm text-slate-600 px-3 py-2 border border-slate-200';

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Politika privatnosti"
      badge="Pravni dokument"
      showVersion={false}
      updated={LEGAL_UPDATED_TEXT}
      currentHref="/politika-privatnosti"
      toc={TOC}
      summary={[
        'Na blockchain ide samo kriptografski otisak, a ime i ostali podaci ostaju u našoj bazi.',
        'Certifikat se može otvoriti samo uz jedinstveni kod koji dijeli polaznik. Pretrage po imenu nema.',
        'Za podatke polaznika odgovara ustanova koja je izdala certifikat, a mi smo izvršilac obrade.',
        'Ustanova može izvesti ili trajno obrisati svoje podatke u sekciji Profil.',
        'Pritužbu možete podnijeti nadležnom organu za zaštitu ličnih podataka u BiH.',
      ]}
    >
      <Section id="uvod" title="1. Ko smo i naše uloge">
        <P>
          Ova Politika objašnjava koje lične podatke obrađujemo na platformi diploma.ba, zašto, koliko dugo, ko ih vidi i kako
          možete ostvariti svoja prava.
        </P>
        <UL>
          <li>
            <B>Pružalac usluge:</B> <Val value={COMPANY.name} />, {COMPANY.address}. E-mail:{' '}
            <a href={`mailto:${COMPANY.email}`} className="text-blue-600 hover:underline">{COMPANY.email}</a>.
          </li>
          <li>
            <B>Podaci o nalogu ustanove:</B> za njih smo mi voditelj obrade.
          </li>
          <li>
            <B>Podaci polaznika (nosilaca certifikata):</B> voditelj obrade je ustanova koja izdaje certifikat, a mi ih obrađujemo kao
            izvršilac, po uputama ustanove i prema{' '}
            <Link href="/ugovor-o-obradi-podataka" className="text-blue-600 hover:underline">Ugovoru o obradi podataka</Link>.
          </li>
        </UL>
      </Section>

      <Section id="podaci" title="2. Podaci koje obrađujemo">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Kategorija</th>
                <th className={th}>Podaci</th>
                <th className={th}>Svrha</th>
                <th className={th}>Pravni osnov</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={td}>Nalog ustanove</td>
                <td className={td}>
                  Naziv ustanove, e-mail adresa, web stranica, lozinka (čuva se samo kao kriptografski hash) ili ime i e-mail s Google
                  računa, logo i dizajn certifikata, datum i verzija prihvaćenih uslova
                </td>
                <td className={td}>Otvaranje i vođenje naloga, izdavanje certifikata, komunikacija s ustanovom</td>
                <td className={td}>Izvršenje ugovora (Uslovi korištenja)</td>
              </tr>
              <tr>
                <td className={td}>Polaznici / nosioci certifikata</td>
                <td className={td}>
                  Ime i prezime, e-mail adresa, naziv i vrsta certifikata, identifikator (npr. broj indeksa), datum izdavanja i isteka,
                  dodatna polja koja ustanova unese
                </td>
                <td className={td}>Izdavanje i slanje certifikata, provjera autentičnosti, oporavak linka na zahtjev polaznika</td>
                <td className={td}>Određuje ustanova kao voditelj obrade; mi obrađujemo po njenim uputama</td>
              </tr>
              <tr>
                <td className={td}>Tehnički podaci</td>
                <td className={td}>IP adresa i podaci o zahtjevima koje bilježe hosting i aplikacija</td>
                <td className={td}>Sigurnost, zaštita od zloupotrebe i ograničenje broja pokušaja</td>
                <td className={td}>Legitimni interes za sigurnost usluge</td>
              </tr>
            </tbody>
          </table>
        </div>
        <P>
          Ne obrađujemo posebne kategorije ličnih podataka (npr. zdravstvene podatke) i ne smiju se unositi u polja certifikata. Ne
          koristimo podatke za reklamiranje niti ih prodajemo.
        </P>
      </Section>

      <Section id="provjera" title="3. Javna provjera certifikata">
        <UL>
          <li>
            Certifikat se otvara samo uz jedinstveni kod (link ili QR kod). Nema pretrage po imenu. Kod ima 64 znaka i ne može se
            pogoditi.
          </li>
          <li>
            Ko ima kod vidi: ime polaznika, naziv i vrstu certifikata, identifikator, naziv ustanove, datume, status (važeći, opozvan,
            istekao) i dodatna polja koja je ustanova unijela. E-mail adresa polaznika se ne prikazuje.
          </li>
          <li>
            Kod dijeli polaznik, pa on odlučuje s kim će ga podijeliti. Ko dobije kod, može ga proslijediti dalje.
          </li>
          <li>
            Javna provjera postoji dok postoji nalog ustanove. Kad se podaci obrišu (vidi tačku 8), certifikat se više ne može
            prikazati.
          </li>
        </UL>
      </Section>

      <Section id="blockchain" title="4. Blockchain i privatnost">
        <UL>
          <li>
            Lični podaci se <B>ne upisuju</B> na blockchain. Na javni blockchain (Base) upisuje se samo kriptografski otisak (hash)
            certifikata.
          </li>
          <li>
            U izračun hasha svakog certifikata ulazi i nasumični kod (salt) koji se čuva samo u našoj bazi. Zato se hash ne može
            pogoditi iz poznatog imena i e-maila. Način izračuna javno je opisan na stranici{' '}
            <Link href="/povjerenje" className="text-blue-600 hover:underline">Povjerenje</Link>.
          </li>
          <li>
            Hash ne smatramo anonimnim. Dok postoje podaci i salt u našoj bazi, hash se može povezati s osobom, pa ga tretiramo kao
            pseudonimizirani podatak.
          </li>
          <li>
            Zapis na blockchainu se ne može obrisati. Kad obrišemo podatke i salt iz baze, hash više ne možemo povezati ni s kim, a
            ostaje samo nečitljiv niz znakova.
          </li>
        </UL>
      </Section>

      <Section id="primaoci" title="5. Ko ima pristup podacima">
        <P>
          Ustanova vidi samo svoje certifikate. Podatke obrađuju i naši podobrađivači, samo u mjeri potrebnoj za rad usluge:
        </P>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Podobrađivač</th>
                <th className={th}>Svrha</th>
                <th className={th}>Lokacija</th>
              </tr>
            </thead>
            <tbody>
              {SUBPROCESSORS.map((s) => (
                <tr key={s.name}>
                  <td className={td}>{s.name}</td>
                  <td className={td}>{s.purpose}</td>
                  <td className={td}>{s.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <P>
          Većina obrade je u Evropskoj uniji (Njemačka, Irska). Ako se podaci obrađuju izvan BiH i EU (npr. kod prijave putem
          Google računa), primjenjujemo zaštitne mjere u skladu s važećim propisima. Podatke ne prodajemo niti dajemo trećim stranama
          u druge svrhe, osim kada to zakon traži.
        </P>
      </Section>

      <Section id="cuvanje" title="6. Koliko dugo čuvamo podatke">
        <UL>
          <li><B>Nalog i certifikati ustanove:</B> dok je nalog aktivan.</li>
          <li>
            <B>Nakon zatvaranja naloga:</B> brišemo podatke polaznika iz baze u roku od 90 dana, osim ako zakon traži drugačije.
            Ustanova može nalog i podatke trajno obrisati i odmah, u sekciji Profil.
          </li>
          <li><B>Tehnički zapisi (IP adrese):</B> kratko, koliko je potrebno za sigurnost i zaštitu od zloupotrebe.</li>
          <li><B>Hash na blockchainu:</B> ostaje trajno jer se ne može obrisati (vidi tačku 4).</li>
        </UL>
      </Section>

      <Section id="sigurnost" title="7. Sigurnost podataka">
        <UL>
          <li>Šifrovan prenos (HTTPS).</li>
          <li>Lozinke se čuvaju kao kriptografski hash, a API ključevi se čuvaju samo kao hash.</li>
          <li>Dvostepena provjera prijave dostupna je svakoj ustanovi.</li>
          <li>Ograničenje broja pokušaja prijave, oporavka linkova i API zahtjeva.</li>
          <li>Ustanova vidi i izvozi samo vlastite certifikate, a pristup administraciji ima samo ovlaštena osoba.</li>
        </UL>
        <P>
          Ako dođe do povrede podataka, obavještavamo ustanovu bez nepotrebnog odlaganja, kako je opisano u Ugovoru o obradi podataka.
        </P>
      </Section>

      <Section id="prava" title="8. Vaša prava">
        <UL>
          <li>
            Imate pravo na uvid, ispravku, brisanje, ograničenje obrade, prigovor i prenosivost podataka, u mjeri u kojoj se to
            primjenjuje prema važećim propisima.
          </li>
          <li>
            <B>Polaznici:</B> zahtjev uputite ustanovi koja je izdala certifikat, jer je ona voditelj obrade. Možete ga poslati i nama
            na {COMPANY.email}, a mi ga prosljeđujemo ustanovi.
          </li>
          <li>
            <B>Ustanove:</B> sve svoje podatke možete izvesti (CSV ili JSON) i trajno obrisati nalog sa svim podacima polaznika u
            sekciji Profil. Ispravka certifikata radi se opozivom i novim izdavanjem.
          </li>
          <li>
            Ograničenje: hash upisan na blockchain ne može se obrisati ni izmijeniti (vidi tačku 4).
          </li>
          <li>
            <B>Pritužba:</B> imate pravo podnijeti pritužbu Agenciji za zaštitu ličnih podataka u Bosni i Hercegovini, ili nadležnom
            organu u zemlji u kojoj živite.
          </li>
        </UL>
      </Section>

      <Section id="obaveznost" title="9. Da li je davanje podataka obavezno">
        <UL>
          <li>
            <B>Ustanova:</B> naziv i e-mail adresa su potrebni za otvaranje naloga. Bez njih ne možemo pružiti uslugu.
          </li>
          <li>
            <B>Polaznik:</B> ime i e-mail su potrebni da bi ustanova mogla izdati certifikat i poslati ga. Ako ih ustanova ne unese,
            certifikat se ne može izdati.
          </li>
        </UL>
      </Section>

      <Section id="kolacici" title="10. Kolačići">
        <P>
          Koristimo samo tehnički neophodne kolačiće za prijavu ustanova. Ne koristimo analitičke ni reklamne kolačiće. Ako to
          ikad promijenimo, ažuriraćemo ovu Politiku i tražiti vaš pristanak prije korištenja.
        </P>
      </Section>

      <Section id="izmjene" title="11. Izmjene i kontakt">
        <P>
          Ovu Politiku možemo mijenjati. Bitne izmjene objavljujemo na ovoj stranici s novim datumom, a ustanovama koje imaju nalog
          javljamo e-mailom. Za pitanja i zahtjeve pišite na{' '}
          <a href={`mailto:${COMPANY.email}`} className="text-blue-600 hover:underline">{COMPANY.email}</a>.
        </P>
      </Section>
    </LegalLayout>
  );
}
