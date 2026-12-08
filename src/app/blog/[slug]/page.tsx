import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Markdown from '@/app/components/Markdown';
import { formatDate, getPublishedPost, readingMinutes } from '@/app/lib/blog';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: 'Članak nije pronađen', robots: { index: false } };

  const url = `https://diploma.ba/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      siteName: 'diploma.ba',
      locale: 'bs_BA',
      type: 'article',
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: post.title }],
    },
  };
}

async function PostContent({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const url = `https://diploma.ba/blog/${post.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    mainEntityOfPage: url,
    url,
    inLanguage: 'bs',
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at,
    image: 'https://diploma.ba/og-image.png',
    author: { '@type': 'Organization', name: 'diploma.ba', url: 'https://diploma.ba' },
    publisher: { '@type': 'Organization', name: 'diploma.ba', url: 'https://diploma.ba' },
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <nav aria-label="Navigacija" className="text-xs text-slate-400 mb-8">
        <Link href="/blog" className="hover:text-slate-700 transition">Blog</Link>
      </nav>

      <article>
        <header className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">{post.title}</h1>
          <p className="mt-3 text-xs text-slate-400">
            <time dateTime={post.published_at ?? undefined}>
              {formatDate(post.published_at)}
            </time>
            {' · '}
            {readingMinutes(post.content)} min čitanja
          </p>
        </header>

        <Markdown content={post.content} />
      </article>

      <aside className="mt-16 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="font-bold text-slate-900">Provjerite certifikat ili izdajte svoje</p>
        <p className="mt-1 text-sm text-slate-600 leading-relaxed">
          Certifikat izdat preko diploma.ba može provjeriti svako, bez registracije, preko QR koda ili koda za provjeru.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/verifikuj" className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 transition">
            Provjeri certifikat
          </Link>
          <Link href="/registracija" className="rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-semibold px-4 py-2.5 transition">
            Registrujte ustanovu
          </Link>
        </div>
      </aside>
    </div>
  );
}

// params se čita unutar Suspense granice, pa Next može odmah poslužiti školjku stranice (Cache Components).
export default function BlogPostPage(props: Props) {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-6 py-16 text-sm text-slate-400">Učitavanje...</div>}>
      <PostContent {...props} />
    </Suspense>
  );
}
