// Cloudflare Worker for the Bible Memory ESV reader.
const readerOrigin = 'https://collinanda.github.io';
const upstream = 'https://api.esv.org/v3/passage/text/';
const singleChapterBooks = new Set(['obadiah', 'philemon', '2 john', '3 john', 'jude']);

function response(body, status = 200, extraHeaders = {}) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': readerOrigin,
      ...extraHeaders,
    },
  });
}

function parseReference(input) {
  // Accept a single chapter or an explicit range within a single chapter.
  const match = input?.trim().match(/^((?:[1-3] )?[A-Za-z]+(?: [A-Za-z]+)*) ([1-9]\d{0,2})(?::([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?)?$/);
  if (!match || input.length > 64) return null;
  const [, book, chapter, first, last] = match;
  const isShortBook = singleChapterBooks.has(book.toLowerCase()) || book.toLowerCase() === 'haggai';
  if (isShortBook && !first) return null;
  if (last && (Number(last) < Number(first) || Number(last) - Number(first) + 1 > (isShortBook ? 6 : 500))) return null;
  return { reference: match[0], chapter: Number(chapter), first: Number(first), last: Number(last ?? first) };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') return response({ service: 'Bible Memory ESV reader' });
    if (url.pathname !== '/passage') return response({ error: 'Not found.' }, 404);
    if (request.headers.get('Origin') !== readerOrigin) return response({ error: 'Use the Bible Memory reader.' }, 403);
    if (request.method !== 'GET') return response({ error: 'Use GET.' }, 405, { Allow: 'GET' });

    const passage = parseReference(url.searchParams.get('q'));
    if (!passage) return response({ error: 'Enter a chapter or a verse range within one chapter. Short books require a verse reference.' }, 400);
    const key = env.ESV_API_KEY?.trim().replace(/^Token\s+/i, '');
    if (!key) return response({ error: 'ESV is not configured.' }, 503);

    const source = new URL(upstream);
    source.searchParams.set('q', passage.reference);
    source.searchParams.set('include-short-copyright', 'true');
    source.searchParams.set('include-footnotes', 'false');
    source.searchParams.set('include-passage-references', 'false');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let stage = 'fetch';
    try {
      const result = await fetch(source, {
        headers: { Authorization: 'Token ' + key },
        // Inspect redirects as responses so the credential never travels to another URL.
        redirect: 'manual',
        signal: controller.signal,
      });
      if (result.status === 429) return response({ error: 'ESV request limit reached. Try again later.' }, 429);
      if (!result.ok) {
        return response({ error: 'ESV is temporarily unavailable.' }, 502, {
          'X-ESV-Upstream-Status': String(result.status),
        });
      }
      stage = 'response';
      const { canonical, parsed, passages } = await result.json();
      if (parsed?.length !== 1 || passages?.length !== 1 || typeof passages[0] !== 'string' || !passages[0].trim()) {
        return response({ error: 'Passage not found.' }, 404);
      }
      const [start, end] = parsed[0];
      const chapterCode = Math.floor(start / 1000);
      if (chapterCode !== Math.floor(end / 1000) || chapterCode % 1000 !== passage.chapter ||
          end < start || end - start + 1 > 500 ||
          (passage.first && (start % 1000 !== passage.first || end % 1000 !== passage.last))) {
        return response({ error: 'Passage is outside the requested range.' }, 400);
      }
      return response({
        reference: canonical,
        translation: 'ESV',
        text: passages[0],
        attributionUrl: 'https://www.esv.org/',
      });
    } catch {
      return response({ error: 'ESV is temporarily unavailable.' }, 502, {
        'X-ESV-Failure': controller.signal.aborted ? 'timeout' : stage,
      });
    } finally {
      clearTimeout(timeout);
    }
  },
};
