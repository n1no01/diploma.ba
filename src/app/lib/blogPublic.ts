'use cache';

// Keširana čitanja za javne stranice bloga (Cache Components).
// Ako baza nije dostupna ili tabela još ne postoji (npr. prvi deploy prije pokretanja docs/blog.sql),
// vraćamo prazan rezultat s vrlo kratkim keširanjem, da build i stranice ne padnu, a da se prazan
// blog ne zadrži u kešu nakon što se baza popravi.
import { Pool } from 'pg';
import { cacheLife, cacheTag } from 'next/cache';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface PublicPostSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  published_at: string | null;
  updated_at: string;
}

export interface PublicPost extends PublicPostSummary {
  content: string;
}

const iso = (d: Date | string | null): string | null => (d ? new Date(d).toISOString() : null);

export async function fetchPublishedPosts(): Promise<PublicPostSummary[]> {
  cacheTag('blog');
  try {
    const r = await pool.query(
      `SELECT id, slug, title, description, published_at, updated_at
       FROM blog_posts
       WHERE published = TRUE AND published_at <= NOW()
       ORDER BY published_at DESC`
    );
    cacheLife('hours');
    return r.rows.map((p) => ({
      ...p,
      published_at: iso(p.published_at),
      updated_at: iso(p.updated_at) as string,
    }));
  } catch (error) {
    console.error('Blog: čitanje članaka nije uspjelo:', error);
    cacheLife('seconds');
    return [];
  }
}

export async function fetchPublishedPost(slug: string): Promise<PublicPost | null> {
  cacheTag('blog');
  try {
    const r = await pool.query(
      `SELECT id, slug, title, description, content, published_at, updated_at
       FROM blog_posts
       WHERE slug = $1 AND published = TRUE AND published_at <= NOW()`,
      [slug]
    );
    cacheLife('hours');
    const p = r.rows[0];
    if (!p) return null;
    return { ...p, published_at: iso(p.published_at), updated_at: iso(p.updated_at) as string };
  } catch (error) {
    console.error('Blog: čitanje članka nije uspjelo:', error);
    cacheLife('seconds');
    return null;
  }
}
