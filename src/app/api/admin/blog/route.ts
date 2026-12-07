import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import {
  BlogError, BlogInput, createPost, deletePost, getPostById, listAllPosts, updatePost, validateBlogInput,
} from '@/app/lib/blog';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  return !!session && session.user?.role === 'ADMIN';
}

function parseInput(body: Record<string, unknown>): BlogInput {
  return {
    slug: String(body.slug ?? '').trim().toLowerCase(),
    title: String(body.title ?? ''),
    description: String(body.description ?? ''),
    content: String(body.content ?? ''),
    published: body.published === true,
  };
}

// Nakon svake izmjene poništavamo keš bloga odmah ({ expire: 0 }), a stranice i sitemap se ponovo
// izgrade pri sljedećoj posjeti.
function refresh(...slugs: (string | null | undefined)[]) {
  revalidateTag('blog', { expire: 0 });
  revalidatePath('/blog');
  revalidatePath('/sitemap.xml');
  for (const s of slugs) if (s) revalidatePath(`/blog/${s}`);
}

function fail(error: unknown) {
  if (error instanceof BlogError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error('Blog admin greška:', error);
  return NextResponse.json({ error: 'Greška na serveru.' }, { status: 500 });
}

export async function GET(req: Request) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: 'Nemate dozvolu pristupa.' }, { status: 403 });

    const id = new URL(req.url).searchParams.get('id');
    if (id) {
      const post = await getPostById(Number(id));
      if (!post) return NextResponse.json({ error: 'Članak nije pronađen.' }, { status: 404 });
      return NextResponse.json({ post });
    }
    return NextResponse.json({ posts: await listAllPosts() });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(req: Request) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: 'Nemate dozvolu pristupa.' }, { status: 403 });

    const input = parseInput(await req.json());
    const invalid = validateBlogInput(input);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

    const post = await createPost(input);
    refresh(post.slug);
    return NextResponse.json({ post });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(req: Request) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: 'Nemate dozvolu pristupa.' }, { status: 403 });

    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id)) return NextResponse.json({ error: 'Neispravan ID.' }, { status: 400 });

    const input = parseInput(body);
    const invalid = validateBlogInput(input);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

    const result = await updatePost(id, input);
    if (!result) return NextResponse.json({ error: 'Članak nije pronađen.' }, { status: 404 });
    refresh(result.post.slug, result.oldSlug);
    return NextResponse.json({ post: result.post });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(req: Request) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: 'Nemate dozvolu pristupa.' }, { status: 403 });

    const id = Number(new URL(req.url).searchParams.get('id'));
    if (!Number.isInteger(id)) return NextResponse.json({ error: 'Neispravan ID.' }, { status: 400 });

    const slug = await deletePost(id);
    if (!slug) return NextResponse.json({ error: 'Članak nije pronađen.' }, { status: 404 });
    refresh(slug);
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
