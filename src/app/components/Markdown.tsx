import type { ReactNode } from 'react';

// Mali Markdown prikaz bez vanjskih paketa. Ne koristi dangerouslySetInnerHTML:
// sav tekst se renderuje kao React čvorovi, pa se HTML iz članka nikad ne izvršava.
// Podržano: ## naslovi, odlomci, **podebljano**, *kurziv*, `kod`, [link](url),
// liste (- i 1.), citati (>), linija (---) i blokovi koda (```).

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function safeHref(url: string): string | null {
  return /^(https?:\/\/|mailto:|\/|#)/i.test(url) ? url : null;
}

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url) && !/^https?:\/\/(www\.)?diploma\.ba(\/|$)/i.test(url);
}

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function renderInline(text: string, keyPrefix = 'i'): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    const key = `${keyPrefix}-${n++}`;
    if (tok.startsWith('**')) {
      out.push(<strong key={key} className="font-semibold text-slate-900">{renderInline(tok.slice(2, -2), key)}</strong>);
    } else if (tok.startsWith('`')) {
      out.push(<code key={key} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[0.9em]">{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('[')) {
      const close = tok.indexOf('](');
      const label = tok.slice(1, close);
      const href = safeHref(tok.slice(close + 2, -1));
      if (href) {
        const ext = isExternal(href);
        out.push(
          <a
            key={key}
            href={href}
            className="text-blue-600 underline underline-offset-2 hover:text-blue-700"
            {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {label}
          </a>
        );
      } else {
        out.push(label);
      }
    } else {
      out.push(<em key={key}>{renderInline(tok.slice(1, -1), key)}</em>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const RE_HEADING = /^(#{1,4})\s+(.*)$/;
const RE_UL = /^\s*[-*]\s+(.*)$/;
const RE_OL = /^\s*\d+[.)]\s+(.*)$/;
const RE_HR = /^\s*---+\s*$/;
const RE_QUOTE = /^\s*>\s?(.*)$/;
const RE_FENCE = /^\s*```/;

function startsBlock(line: string): boolean {
  return RE_HEADING.test(line) || RE_UL.test(line) || RE_OL.test(line) || RE_HR.test(line) || RE_QUOTE.test(line) || RE_FENCE.test(line);
}

export default function Markdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i++; continue; }

    if (RE_FENCE.test(line)) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !RE_FENCE.test(lines[i])) code.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={k++} className="overflow-x-auto rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed p-4 my-6">
          <code>{code.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const h = line.match(RE_HEADING);
    if (h) {
      // Naslov članka je h1 na stranici, pa se "#" i "##" prikazuju kao h2.
      const level = Math.max(2, h[1].length);
      const text = h[2].trim();
      const id = slugifyHeading(text);
      const cls = level === 2
        ? 'text-2xl font-bold text-slate-900 mt-12 mb-4 scroll-mt-24'
        : 'text-lg font-bold text-slate-900 mt-8 mb-3 scroll-mt-24';
      const Tag = (`h${level}` as 'h2' | 'h3' | 'h4');
      blocks.push(<Tag key={k++} id={id || undefined} className={cls}>{renderInline(text, `h${k}`)}</Tag>);
      i++;
      continue;
    }

    if (RE_HR.test(line)) {
      blocks.push(<hr key={k++} className="my-10 border-slate-200" />);
      i++;
      continue;
    }

    if (RE_QUOTE.test(line)) {
      const q: string[] = [];
      while (i < lines.length && RE_QUOTE.test(lines[i])) q.push(lines[i++].match(RE_QUOTE)![1]);
      blocks.push(
        <blockquote key={k++} className="my-6 border-l-4 border-blue-200 bg-blue-50/60 rounded-r-xl px-5 py-3 text-slate-700 leading-relaxed">
          {renderInline(q.join(' '), `q${k}`)}
        </blockquote>
      );
      continue;
    }

    if (RE_UL.test(line) || RE_OL.test(line)) {
      const ordered = RE_OL.test(line) && !RE_UL.test(line);
      const re = ordered ? RE_OL : RE_UL;
      const items: string[] = [];
      const start = ordered ? parseInt(line.trim(), 10) : undefined;
      while (i < lines.length) {
        if (re.test(lines[i])) { items.push(lines[i++].match(re)![1]); continue; }
        // prazan red između stavki ne prekida listu (inače bi svaka stavka dobila broj 1)
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j > i && j < lines.length && re.test(lines[j])) { i = j; continue; }
        break;
      }
      const Tag = ordered ? 'ol' : 'ul';
      blocks.push(
        <Tag key={k++} {...(ordered && start && start > 1 ? { start } : {})} className={`my-5 ml-6 space-y-2 text-slate-700 leading-relaxed ${ordered ? 'list-decimal' : 'list-disc'}`}>
          {items.map((it, idx) => <li key={idx}>{renderInline(it, `l${k}-${idx}`)}</li>)}
        </Tag>
      );
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) para.push(lines[i++].trim());
    blocks.push(<p key={k++} className="my-5 text-slate-700 leading-relaxed">{renderInline(para.join(' '), `p${k}`)}</p>);
  }

  return <>{blocks}</>;
}
