import { Pool } from 'pg';
import { fetchPublishedPost, fetchPublishedPosts, type PublicPost, type PublicPostSummary } from './blogPublic';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  description: string;
  content: string;
  published: boolean;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface BlogInput {
  slug: string;
  title: string;
  description: string;
  content: string;
  published: boolean;
}

const MONTHS = [
  'januar', 'februar', 'mart', 'april', 'maj', 'juni',
  'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar',
];

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()}. ${MONTHS[date.getMonth()]} ${date.getFullYear()}.`;
}

export function readingMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function isValidSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

// Validacija ulaza iz admin forme. Vraća poruku greške ili null.
export function validateBlogInput(v: Partial<BlogInput>): string | null {
  if (!v.title || !v.title.trim() || v.title.length > 200) return 'Naslov je obavezan (do 200 znakova).';
  if (!v.slug || !isValidSlug(v.slug)) return 'Slug smije imati samo mala slova, brojke i crtice (npr. kako-provjeriti-diplomu).';
  if (!v.description || !v.description.trim() || v.description.length > 320) return 'Opis je obavezan (do 320 znakova).';
  if (!v.content || !v.content.trim() || v.content.length > 100000) return 'Tekst je obavezan (do 100 000 znakova).';
  return null;
}

// Javne stranice ne smiju pasti ako tabela još ne postoji ili baza nije dostupna.
// Čitanje je keširano u blogPublic.ts, a admin ga poništava tagom "blog".
export async function getPublishedPosts(): Promise<PublicPostSummary[]> {
  try {
    return await fetchPublishedPosts();
  } catch (error) {
    console.error('Blog: čitanje članaka nije uspjelo:', error);
    return [];
  }
}

export async function getPublishedPost(slug: string): Promise<PublicPost | null> {
  if (!isValidSlug(slug)) return null;
  try {
    return await fetchPublishedPost(slug);
  } catch (error) {
    console.error('Blog: čitanje članka nije uspjelo:', error);
    return null;
  }
}

// ---- Admin ----

export class BlogError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function mapDbError(error: unknown): never {
  const code = (error as { code?: string })?.code;
  if (code === '23505') throw new BlogError('Članak s ovim slugom već postoji.', 409);
  if (code === '42P01') throw new BlogError('Tabela blog_posts ne postoji. Pokrenite docs/blog.sql u Neon SQL editoru.', 500);
  throw error;
}

export async function listAllPosts(): Promise<Omit<BlogPost, 'content'>[]> {
  try {
    const r = await pool.query(
      `SELECT id, slug, title, description, published, published_at, created_at, updated_at
       FROM blog_posts ORDER BY COALESCE(published_at, created_at) DESC`
    );
    return r.rows;
  } catch (error) {
    return mapDbError(error);
  }
}

export async function getPostById(id: number): Promise<BlogPost | null> {
  try {
    const r = await pool.query('SELECT * FROM blog_posts WHERE id = $1', [id]);
    return r.rows[0] || null;
  } catch (error) {
    return mapDbError(error);
  }
}

export async function createPost(input: BlogInput): Promise<BlogPost> {
  try {
    const r = await pool.query(
      `INSERT INTO blog_posts (slug, title, description, content, published, published_at)
       VALUES ($1, $2, $3, $4, $5, CASE WHEN $5 THEN NOW() ELSE NULL END)
       RETURNING *`,
      [input.slug, input.title.trim(), input.description.trim(), input.content, input.published]
    );
    return r.rows[0];
  } catch (error) {
    return mapDbError(error);
  }
}

// Datum objave se postavlja pri prvom objavljivanju i ne mijenja se kasnije.
export async function updatePost(id: number, input: BlogInput): Promise<{ post: BlogPost; oldSlug: string } | null> {
  try {
    const old = await pool.query('SELECT slug FROM blog_posts WHERE id = $1', [id]);
    if (old.rows.length === 0) return null;
    const r = await pool.query(
      `UPDATE blog_posts
       SET slug = $1, title = $2, description = $3, content = $4, published = $5,
           published_at = CASE WHEN $5 AND published_at IS NULL THEN NOW() ELSE published_at END,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [input.slug, input.title.trim(), input.description.trim(), input.content, input.published, id]
    );
    return { post: r.rows[0], oldSlug: old.rows[0].slug };
  } catch (error) {
    return mapDbError(error);
  }
}

export async function deletePost(id: number): Promise<string | null> {
  try {
    const r = await pool.query('DELETE FROM blog_posts WHERE id = $1 RETURNING slug', [id]);
    return r.rows[0]?.slug || null;
  } catch (error) {
    return mapDbError(error);
  }
}
