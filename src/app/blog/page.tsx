import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatDate, getPublishedPosts } from '@/app/lib/blog';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Vodiči o provjeri diploma i certifikata, izdavanju digitalnih certifikata i zaštiti od falsifikata, za poslodavce, škole i centre za obuku.',
};

async function PostList() {
  const posts = await getPublishedPosts();

  if (posts.length === 0) {
    return <p className="text-sm text-slate-500">Prvi članci stižu uskoro.</p>;
  }

  return (
    <ul className="space-y-8 list-none p-0 m-0">
      {posts.map((p) => (
        <li key={p.id}>
          <article>
            <time dateTime={p.published_at ?? undefined} className="text-xs text-slate-400">
              {formatDate(p.published_at)}
            </time>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              <Link href={`/blog/${p.slug}`} className="hover:text-blue-600 transition">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{p.description}</p>
            <Link href={`/blog/${p.slug}`} className="mt-2 inline-block text-sm font-semibold text-blue-600 hover:text-blue-700">
              Pročitaj članak
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
}

export default function BlogIndexPage() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-16">
      <header className="mb-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Blog</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Provjera i izdavanje certifikata
        </h1>
        <p className="mt-3 text-slate-600 leading-relaxed">
          Praktični vodiči za poslodavce, škole i centre za obuku: kako provjeriti da li je certifikat stvaran i kako izdati certifikate kojima se vjeruje.
        </p>
      </header>

      <Suspense fallback={<p className="text-sm text-slate-400">Učitavanje...</p>}>
        <PostList />
      </Suspense>
    </div>
  );
}
