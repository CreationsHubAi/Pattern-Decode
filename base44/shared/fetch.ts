// Everything that touches the network, shared by the backend functions: opening pages, checking
// quotations against them, and looking up footage and photographs.
import { gettyId, hostOf, htmlToText, normalize, postRef, postToken, quoteFound, safeUrl, text, videoRef } from './topic.ts';

export const AGENT = { 'User-Agent': 'Truth/4.0 (document research tool)' };

export const RULES = `HOUSE RULES (they apply to everything you return):
- Real, checkable sources only. Never invent a document, a quotation, a person, a date or a web address. If you cannot find something, leave it out.
- A quotation is the source's exact words, copied character for character. Never paraphrase inside a quotation.
- The job is to TEST the conspiracy theory, not to confirm it and not to debunk it. Some conspiracy theories turned out to be true and are now on the record; many are false; most are a mix. Look as hard for the evidence against it as for the evidence for it, and let the documents decide.
- An official account is a source like any other: it is weighed on the documents, not taken on trust. The same goes for the theory's proponents. Never mock the theory or the people who hold it.
- Wrongdoing belongs to the specific people, governments, companies, organisations and decisions that the record names. Never attribute it to an ethnic, religious or national group as a whole, and never treat membership of such a group as evidence of anything. If the researcher's wording does that, investigate where that claim comes from and what the record shows, and say so plainly.
- For a living or historical person: only what is on the record (their acts, statements, rulings against them). An allegation is reported as an allegation, with who makes it. Never state that someone committed a crime unless a court or official inquiry found it.
- Sober, plain language. No sensational wording.`;

export async function get(url: string, ms: number, headers: Record<string, string> = {}) {
  return await fetch(url, { headers: { ...AGENT, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(ms) });
}

// Reads at most `limit` bytes of a response, so a huge scan cannot exhaust memory.
export async function readText(response: Response, limit: number) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let out = '';
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    out += decoder.decode(value, { stream: true });
  }
  await reader.cancel().catch(() => {});
  return out;
}

export async function inBatches<T, R>(items: T[], size: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    const settled = await Promise.allSettled(items.slice(i, i + size).map(work));
    for (const result of settled) if (result.status === 'fulfilled') out.push(result.value);
  }
  return out;
}

export async function ask(base44: any, prompt: string, schema: any, web: boolean) {
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    add_context_from_internet: web,
    response_json_schema: schema,
  });
  return typeof result === 'string' ? JSON.parse(result) : result;
}

export function words(value: unknown) {
  return text(value, 80).replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

// Opens each web page and keeps only the quotations that are really on it.
export async function checkDocument(doc: any) {
  if (doc.origin !== 'web') return;
  if (postRef(doc.url)) return await checkPost(doc);
  try {
    const response = await get(doc.url, 9000, { Accept: 'text/html,application/xhtml+xml,text/plain' });
    if (response.status === 404 || response.status === 410) {
      doc.status = 'dead';
      return;
    }
    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (!response.ok || !/text\/(html|plain)|xhtml/.test(type)) {
      doc.status = response.ok ? 'ok' : 'blocked';
      return;
    }
    const html = await readText(response, 1_500_000);
    doc.image = pageImage(html, doc.url);
    const page = htmlToText(html);
    // A page that renders in the browser arrives almost empty: nothing to check against.
    if (normalize(page).length < 600) {
      doc.status = 'blocked';
      return;
    }
    doc.status = 'ok';
    doc.passages = doc.passages
      .map((p: any) => ({ ...p, check: quoteFound(p.text, page) ? 'found' : 'not_found' }))
      .filter((p: any) => p.check === 'found');
  } catch {
    doc.status = 'blocked';
  }
}

// An X (Twitter) post cannot be opened like a page, so its words and pictures are read from the
// public embed service, with a public mirror as a second try.
export async function readPost(url: string) {
  const ref = postRef(url);
  if (!ref) return null;
  try {
    const response = await get(`https://cdn.syndication.twimg.com/tweet-result?id=${ref.id}&token=${postToken(ref.id)}&lang=en`, 6000, { Accept: 'application/json' });
    const post = response.ok ? await response.json() : null;
    if (post?.text) {
      const media = Array.isArray(post.mediaDetails) ? post.mediaDetails : [];
      return {
        text: text(post.text, 1200),
        author: text(post.user?.screen_name ? `${post.user?.name || ''} (@${post.user.screen_name})` : '', 120),
        date: text(post.created_at, 10),
        photos: media.filter((m: any) => m?.type === 'photo').map((m: any) => safeUrl(m.media_url_https)).filter(Boolean),
      };
    }
  } catch {
    // Falls through to the mirror.
  }
  try {
    const response = await get(`https://api.fxtwitter.com/${ref.user}/status/${ref.id}`, 6000, { Accept: 'application/json' });
    const post = response.ok ? (await response.json())?.tweet : null;
    if (!post?.text) return null;
    const stamp = Number(post.created_timestamp);
    return {
      text: text(post.text, 1200),
      author: text(post.author?.screen_name ? `${post.author?.name || ''} (@${post.author.screen_name})` : '', 120),
      date: stamp ? new Date(stamp * 1000).toISOString().slice(0, 10) : '',
      photos: (Array.isArray(post.media?.photos) ? post.media.photos : []).map((m: any) => safeUrl(m?.url)).filter(Boolean),
    };
  } catch {
    return null;
  }
}

async function checkPost(doc: any) {
  const post = await readPost(doc.url);
  if (!post) {
    doc.status = 'blocked';
    return;
  }
  doc.status = 'ok';
  doc.image = post.photos[0] || '';
  doc.author = doc.author || post.author;
  doc.date = doc.date || post.date;
  const quoted = doc.passages.length > 0;
  doc.passages = doc.passages
    .map((p: any) => ({ ...p, check: quoteFound(p.text, post.text) ? 'found' : 'not_found' }))
    .filter((p: any) => p.check === 'found');
  // A post added with no quotation is recorded in its own words.
  if (!quoted) doc.passages = [{ text: text(post.text, 600), locator: 'post', check: 'found' }];
}

const GRAPHIC = /\b(killed|kills|dead|death|deaths|bodies|body|massacre|corpse|wounded|bloody|execution|airstrike|air strike|bombing|shot)\b/i;

export async function checkVideo(raw: any) {
  const url = safeUrl(raw?.url);
  if (!url) return null;
  const { provider, id } = videoRef(url);
  const base = {
    url,
    provider,
    title: text(raw.title, 200),
    publisher: text(raw.publisher, 120),
    date: text(raw.date, 40),
    shows: text(raw.shows, 400),
    embed: '',
    file: '',
    thumb: '',
    license: '',
    graphic: Boolean(raw.graphic),
  };
  try {
    if (provider === 'youtube') {
      if (!id) return null;
      const response = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, 8000);
      if (!response.ok) return null;
      const meta = await response.json();
      return {
        ...base,
        url: `https://www.youtube.com/watch?v=${id}`,
        title: text(meta.title, 200) || base.title,
        publisher: text(meta.author_name, 120) || base.publisher,
        embed: `https://www.youtube-nocookie.com/embed/${id}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
    if (provider === 'archive') {
      if (!id) return null;
      const response = await get(`https://archive.org/metadata/${id}/metadata`, 8000);
      const meta = response.ok ? (await response.json())?.result : null;
      if (meta?.mediatype !== 'movies') return null;
      return {
        ...base,
        title: text(meta.title, 200) || base.title,
        publisher: text(Array.isArray(meta.creator) ? meta.creator[0] : meta.creator, 120) || base.publisher,
        date: text(meta.date, 40) || base.date,
        embed: `https://archive.org/embed/${id}`,
        thumb: `https://archive.org/services/img/${id}`,
      };
    }
    if (provider === 'commons') return id ? base : null;
    const response = await get(url, 8000, { Accept: 'text/html' });
    return response.status === 404 || response.status === 410 ? null : base;
  } catch {
    return provider === 'link' ? base : null;
  }
}

// Freely licensed video from Wikimedia Commons, playable in the page.
export async function commonsVideos(terms: string) {
  const query = words(terms);
  if (!query) return [];
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=5&gsrsearch=${encodeURIComponent(`${query} filetype:video`)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&iiextmetadatafilter=DateTimeOriginal|Artist|ImageDescription|LicenseShortName`;
  const response = await get(url, 9000);
  if (!response.ok) return [];
  const pages = Object.values((await response.json())?.query?.pages || {}) as any[];
  return pages
    .map((page) => {
      const info = page?.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      const plain = (value: unknown) => text(htmlToText(String(value || '')), 300);
      if (!info?.url || !info?.descriptionurl) return null;
      return {
        url: info.descriptionurl,
        provider: 'commons',
        title: text(String(page.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '), 200),
        publisher: plain(meta.Artist?.value).slice(0, 120),
        date: plain(meta.DateTimeOriginal?.value).slice(0, 40),
        shows: plain(meta.ImageDescription?.value),
        embed: '',
        file: info.url,
        thumb: info.thumburl || '',
        license: plain(meta.LicenseShortName?.value).slice(0, 40),
        graphic: false,
      };
    })
    .filter(Boolean);
}


export function isGraphic(value: string): boolean {
  return GRAPHIC.test(value);
}

// The picture a page offers for itself (og:image), if it has one.
export function pageImage(html: string, base: string): string {
  const tag = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i)?.[0] || '';
  const raw = tag.match(/content=["']([^"']+)["']/i)?.[1] || '';
  if (!raw) return '';
  try {
    return safeUrl(new URL(raw.replace(/&amp;/g, '&'), base).toString());
  } catch {
    return '';
  }
}

// Freely licensed photographs from Wikimedia Commons, each with its credit and licence.
export async function commonsImages(terms: string, limit = 12) {
  const query = words(terms);
  if (!query) return [];
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&iiextmetadatafilter=DateTimeOriginal|Artist|ImageDescription|LicenseShortName`;
  const response = await get(url, 9000);
  if (!response.ok) return [];
  const pages = Object.values((await response.json())?.query?.pages || {}) as any[];
  const plain = (value: unknown, max: number) => text(htmlToText(String(value || '')), max);
  return pages
    .sort((a, b) => (a?.index || 0) - (b?.index || 0))
    .map((page) => {
      const info = page?.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      if (!info?.url || !info?.descriptionurl || !/^image\/(jpeg|png|gif|webp)$/.test(info.mime || '')) return null;
      return {
        url: info.descriptionurl,
        file: info.url,
        thumb: info.thumburl || info.url,
        title: text(String(page.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '), 200),
        credit: plain(meta.Artist?.value, 120),
        date: plain(meta.DateTimeOriginal?.value, 40),
        description: plain(meta.ImageDescription?.value, 300),
        license: plain(meta.LicenseShortName?.value, 40),
        origin: 'commons',
      };
    })
    .filter(Boolean);
}

const PICTURE = /^image\/(jpeg|png|gif|webp|avif)/;

async function isPicture(url: string) {
  try {
    const response = await get(url, 5000, { Accept: 'image/*' });
    const type = (response.headers.get('content-type') || '').toLowerCase();
    await response.body?.cancel().catch(() => {});
    return response.ok && PICTURE.test(type);
  } catch {
    return false;
  }
}

// The picture a page shows, when the page can be opened.
async function pagePicture(url: string) {
  try {
    const response = await get(url, 7000, { Accept: 'text/html,application/xhtml+xml,image/*' });
    if (response.status === 404 || response.status === 410) return { gone: true, picture: '' };
    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (response.ok && PICTURE.test(type)) {
      await response.body?.cancel().catch(() => {});
      return { gone: false, picture: url };
    }
    if (!response.ok || !/html/.test(type)) return { gone: false, picture: '' };
    return { gone: false, picture: pageImage(await readText(response, 400_000), url) };
  } catch {
    return { gone: false, picture: '' };
  }
}

// A photograph found anywhere on the web is kept only if it can be traced: the page it is on has
// to exist and a picture has to be really there. Posts on X and Getty Images pages are read
// through those sites' own embed services. Nothing here is free to reuse unless the page says so.
export async function checkImage(raw: any) {
  const url = safeUrl(raw?.url);
  if (!url) return null;
  const base = {
    url,
    file: '',
    thumb: '',
    title: text(raw.title, 200),
    credit: text(raw.credit, 120) || hostOf(url),
    date: text(raw.date, 40),
    description: text(raw.shows, 300),
    license: 'Rights reserved',
    origin: 'web',
  };

  if (postRef(url)) {
    const post = await readPost(url);
    if (!post?.photos.length) return null;
    return {
      ...base,
      file: post.photos[0],
      thumb: post.photos[0],
      title: base.title || text(post.text, 120),
      credit: post.author || base.credit,
      date: post.date || base.date,
      description: text(`Posted on X: "${post.text}"`, 300),
    };
  }

  const getty = gettyId(url);
  if (getty) {
    try {
      const response = await get(`https://embed.gettyimages.com/oembed?url=${encodeURIComponent(`http://gty.im/${getty}`)}`, 6000, { Accept: 'application/json' });
      const meta = response.ok ? await response.json() : null;
      const thumb = safeUrl(meta?.thumbnail_url);
      if (thumb) {
        const { picture } = await pagePicture(url);
        return {
          ...base,
          file: picture || thumb,
          thumb,
          title: text(meta.title, 200) || base.title,
          credit: text([meta.photographer, meta.collection, 'Getty Images'].filter(Boolean).join(' / '), 120),
          description: text(meta.caption, 300) || base.description,
        };
      }
    } catch {
      // Falls through to opening the page like any other.
    }
  }

  if (!base.title) return null;
  const { gone, picture } = await pagePicture(url);
  if (gone) return null;
  const direct = safeUrl(raw?.image_url);
  const file = picture || (direct && (await isPicture(direct)) ? direct : '');
  return file ? { ...base, file, thumb: file } : null;
}

const CC: Record<string, string> = { cc0: 'CC0', pdm: 'Public domain' };

// Openly licensed photographs from Openverse, which indexes Flickr, museums and libraries.
export async function openverseImages(terms: string, limit = 8) {
  const query = words(terms);
  if (!query) return [];
  const response = await get(`https://api.openverse.org/v1/images/?format=json&page_size=${limit}&q=${encodeURIComponent(query)}`, 9000, { Accept: 'application/json' });
  if (!response.ok) return [];
  const results = (await response.json())?.results;
  return (Array.isArray(results) ? results : [])
    .map((item: any) => {
      if (!item?.url || !item?.foreign_landing_url || !item?.title) return null;
      const license = String(item.license || '').toLowerCase();
      return {
        url: item.foreign_landing_url,
        file: item.url,
        thumb: item.thumbnail || item.url,
        title: text(item.title, 200),
        credit: text(item.creator, 120) || hostOf(String(item.foreign_landing_url)),
        date: '',
        description: '',
        license: text(CC[license] || (license ? `CC ${license.toUpperCase()} ${item.license_version || ''}` : ''), 40),
        origin: 'openverse',
      };
    })
    .filter(Boolean);
}

// Historical photographs, prints and postcards from the Library of Congress.
export async function locImages(terms: string, limit = 8) {
  const query = words(terms);
  if (!query) return [];
  const response = await get(`https://www.loc.gov/photos/?fo=json&at=results&c=${limit}&q=${encodeURIComponent(query)}`, 9000, { Accept: 'application/json' });
  if (!response.ok) return [];
  const results = (await response.json())?.results;
  return (Array.isArray(results) ? results : [])
    .map((item: any) => {
      // The first address is a 150-pixel thumbnail; an item with nothing larger is not online.
      const sizes = (Array.isArray(item?.image_url) ? item.image_url : []).map((u: unknown) => String(u).replace(/#.*$/, ''));
      if (sizes.length < 2 || !item?.url || !item?.title || item.access_restricted) return null;
      const creator = text(item.item?.creators?.[0]?.title, 80);
      return {
        url: item.url,
        file: sizes[sizes.length - 1],
        thumb: sizes[1],
        title: text(item.title, 200),
        credit: creator ? `${creator}, Library of Congress` : 'Library of Congress',
        date: text(item.date, 40),
        description: text((Array.isArray(item.description) ? item.description : []).join(' '), 300),
        license: '',
        origin: 'loc',
      };
    })
    .filter(Boolean);
}

// The signed-in user, or null. Any other failure is a real error.
export async function signedIn(base44: any) {
  return await base44.auth.me().catch((e: any) => (e?.status === 401 ? null : Promise.reject(e)));
}

export function rows(found: any): any[] {
  return Array.isArray(found) ? found : found?.items || [];
}
