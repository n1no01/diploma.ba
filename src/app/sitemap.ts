import { MetadataRoute } from 'next';
import { getPublishedPosts } from '@/app/lib/blog';

const baseUrl = 'https://diploma.ba';

// Datumi izmjene su stvarni, ne "danas" pri svakom zahtjevu (Google takve datume ignoriše).
// Kad značajno izmijeniš stranicu, ažuriraj njen datum ovdje.
const STATIC_PAGES: { path: string; lastModified: string; priority: number }[] = [
  { path: '', lastModified: '2026-12-07', priority: 1.0 },
  { path: '/verifikuj', lastModified: '2026-12-07', priority: 0.9 },
  { path: '/blog', lastModified: '2026-12-07', priority: 0.8 },
  { path: '/institucije', lastModified: '2026-12-07', priority: 0.7 },
  { path: '/docs', lastModified: '2026-12-07', priority: 0.6 },
  { path: '/povjerenje', lastModified: '2026-12-04', priority: 0.6 },
  { path: '/politika-privatnosti', lastModified: '2026-12-04', priority: 0.4 },
  { path: '/uslovi-koristenja', lastModified: '2026-12-04', priority: 0.3 },
  { path: '/ugovor-o-obradi-podataka', lastModified: '2026-12-04', priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${baseUrl}${p.path}`,
    lastModified: new Date(p.lastModified),
    priority: p.priority,
  }));

  const posts = await getPublishedPosts();
  const postPages: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${baseUrl}/blog/${p.slug}`,
    lastModified: new Date(p.updated_at),
    priority: 0.7,
  }));

  return [...pages, ...postPages];
}
