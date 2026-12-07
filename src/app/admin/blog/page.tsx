'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Markdown, { slugifyHeading } from '@/app/components/Markdown';

interface PostRow {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
}

interface Draft {
  id: number | null;
  slug: string;
  title: string;
  description: string;
  content: string;
  published: boolean;
}

const EMPTY: Draft = { id: null, slug: '', title: '', description: '', content: '', published: false };

const inputCls =
  'w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition';

function fmt(d: string | null): string {
  if (!d) return '—';
  const date = new Date(d);
  return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}.`;
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    loadPosts();
  }, []);

  async function loadPosts() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri učitavanju.');
      setPosts(data.posts);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri učitavanju.');
    } finally {
      setLoading(false);
    }
  }

  function newPost() {
    setDraft({ ...EMPTY });
    setSlugTouched(false);
    setPreview(false);
    setNotice('');
    setError('');
  }

  async function editPost(id: number) {
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/admin/blog?id=${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri učitavanju članka.');
      const p = data.post;
      setDraft({ id: p.id, slug: p.slug, title: p.title, description: p.description, content: p.content, published: p.published });
      setSlugTouched(true);
      setPreview(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri učitavanju članka.');
    }
  }

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/blog', {
        method: draft.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri spremanju.');
      const p = data.post;
      setDraft({ id: p.id, slug: p.slug, title: p.title, description: p.description, content: p.content, published: p.published });
      setNotice(p.published ? 'Spremljeno i objavljeno.' : 'Spremljeno kao skica.');
      await loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri spremanju.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!draft?.id) return;
    if (!window.confirm('Obrisati ovaj članak? Ovo se ne može poništiti.')) return;
    try {
      const res = await fetch(`/api/admin/blog?id=${draft.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Greška pri brisanju.');
      setDraft(null);
      setNotice('Članak je obrisan.');
      await loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri brisanju.');
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-12 text-slate-800">
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link href="/admin" className="text-xs font-semibold text-slate-400 hover:text-slate-700 transition">
            ← Admin
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Blog</h1>
          <p className="text-slate-500 text-sm mt-1">Pišite i objavljujte članke bez deploya. Tekst se piše u Markdownu.</p>
        </div>
        <button
          type="button"
          onClick={newPost}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
        >
          Novi članak
        </button>
      </div>

      {error && <p className="mb-4 text-xs p-3 rounded-xl border font-medium text-red-700 bg-red-50 border-red-200">{error}</p>}
      {notice && <p className="mb-4 text-xs p-3 rounded-xl border font-medium text-emerald-700 bg-emerald-50 border-emerald-200">{notice}</p>}

      {draft && (
        <section className="bg-white border border-slate-200 rounded-3xl shadow-xl p-6 sm:p-8 mb-10 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Naslov</label>
            <input
              className={inputCls}
              value={draft.title}
              maxLength={200}
              onChange={(e) => {
                update('title', e.target.value);
                if (!slugTouched) update('slug', slugifyHeading(e.target.value).slice(0, 120));
              }}
              placeholder="Kako provjeriti da li je diploma originalna?"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Slug (adresa)</label>
            <input
              className={inputCls}
              value={draft.slug}
              onChange={(e) => {
                setSlugTouched(true);
                update('slug', e.target.value.toLowerCase());
              }}
              placeholder="kako-provjeriti-diplomu"
            />
            <p className="text-[11px] text-slate-400 mt-1.5">
              diploma.ba/blog/{draft.slug || '…'} (nakon objave ga nemojte mijenjati, jer se mijenja adresa članka)
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Opis za Google <span className="text-slate-400 font-normal lowercase">({draft.description.length}/320)</span>
            </label>
            <textarea
              className={`${inputCls} h-20 resize-y`}
              value={draft.description}
              maxLength={320}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Jedna do dvije rečenice koje će se prikazati ispod naslova u rezultatima pretrage."
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Tekst (Markdown)</label>
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreview(false)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${!preview ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
                >
                  Uredi
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(true)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${preview ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
                >
                  Pregled
                </button>
              </div>
            </div>
            {preview ? (
              <div className="min-h-[24rem] rounded-xl border border-slate-200 bg-white px-6 py-2">
                <Markdown content={draft.content || '*Nema teksta.*'} />
              </div>
            ) : (
              <textarea
                className={`${inputCls} h-[28rem] font-mono text-[13px] leading-relaxed resize-y`}
                value={draft.content}
                onChange={(e) => update('content', e.target.value)}
                placeholder={'Uvodni odlomak.\n\n## Prvi naslov\n\nTekst, **podebljano**, [link](https://diploma.ba/verifikuj)\n\n- stavka\n- stavka'}
              />
            )}
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 accent-blue-600"
              checked={draft.published}
              onChange={(e) => update('published', e.target.checked)}
            />
            Objavljeno (vidljivo javno i u sitemapu)
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Spremanje...' : 'Spremi'}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:border-slate-300 transition cursor-pointer"
            >
              Zatvori
            </button>
            {draft.id && draft.published && (
              <a
                href={`/blog/${draft.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Otvori članak ↗
              </a>
            )}
            {draft.id && (
              <button
                type="button"
                onClick={remove}
                className="ml-auto text-sm font-semibold text-red-600 hover:text-red-700 cursor-pointer"
              >
                Obriši
              </button>
            )}
          </div>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Učitavanje...</p>
        ) : posts.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Još nema članaka. Kliknite na "Novi članak".</p>
        ) : (
          <ul className="divide-y divide-slate-100 list-none m-0 p-0">
            {posts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 text-sm truncate">{p.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    /blog/{p.slug} · {p.published ? `objavljeno ${fmt(p.published_at)}` : 'skica'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => editPost(p.id)}
                  className="shrink-0 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:border-slate-300 transition cursor-pointer"
                >
                  Uredi
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
