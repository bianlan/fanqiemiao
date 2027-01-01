/**
 * Qimao download client. Request signing, AES decrypt and ZIP unpack follow the existing Node implementation.
 */
import { connect } from 'cloudflare:sockets';
import { gunzipSync, inflateSync, brotliDecompressSync } from 'node:zlib';
import { queryEncode, requestHeaders, sign } from './qimao-sign.js';
import { unzipChapters } from './qimao-crypto.js';

const ALLOWED = new Set(['api-bc.wtzw.com', 'api-ks.wtzw.com', 'cdn.wtzw.com', 'www.qimao.com']);

export class QimaoError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function assertHost(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:') throw new QimaoError('blocked upstream');
  if (!ALLOWED.has(u.hostname) && !u.hostname.endsWith('.wtzw.com') && !u.hostname.endsWith('.qimao.com')) {
    throw new QimaoError('blocked upstream host');
  }
}

/**
 * Workers fetch drops empty header values, and Qimao only returns data when the
 * signed AUTHORIZATION and qm-params headers are present and empty. Send the
 * original signed request over TLS so those empty headers stay on the wire.
 */
async function qimaoFetch(url, bookID) {
  const headers = requestHeaders(bookID);
  const raw = await httpsGet(url, headers);
  return new Response(raw.body, { status: raw.status, headers: { 'Content-Type': raw.contentType || 'application/octet-stream' } });
}

async function httpsGet(url, headers) {
  const u = new URL(url);
  assertHost(url);
  const socket = connect({ hostname: u.hostname, port: 443 }, { secureTransport: 'on', allowHalfOpen: true });
  try {
    await socket.opened;
  } catch (err) {
    throw new Error('open ' + (err && err.message ? err.message : String(err)));
  }
  const lines = [`GET ${u.pathname}${u.search} HTTP/1.1`, `Host: ${u.hostname}`, 'Connection: close', 'Accept-Encoding: identity'];
  for (const [name, value] of Object.entries(headers)) lines.push(`${name}: ${value}`);
  const writer = socket.writable.getWriter();
  try {
    await writer.write(new TextEncoder().encode(lines.join('\r\n') + '\r\n\r\n'));
  } catch (err) {
    throw new Error('write ' + (err && err.message ? err.message : String(err)));
  }
  const reader = socket.readable.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    total += value.byteLength;
    if (total > 80 * 1024 * 1024) throw new QimaoError('七猫响应过大');
  }
  return parseHttp(Buffer.concat(chunks));
}

function parseHttp(buf) {
  const split = buf.indexOf('\r\n\r\n');
  if (split < 0) throw new QimaoError('七猫响应无法解析');
  const head = buf.subarray(0, split).toString('latin1');
  const lines = head.split('\r\n');
  const status = Number((lines[0].match(/HTTP\/\d(?:\.\d)?\s+(\d+)/) || [])[1] || 0);
  const hdrs = {};
  for (const line of lines.slice(1)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    hdrs[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  let body = buf.subarray(split + 4);
  if ((hdrs['transfer-encoding'] || '').toLowerCase().includes('chunked')) body = dechunk(body);
  const enc = (hdrs['content-encoding'] || '').toLowerCase();
  if (enc === 'gzip') body = gunzipSync(body);
  else if (enc === 'deflate') body = inflateSync(body);
  else if (enc === 'br') body = brotliDecompressSync(body);
  return { status, body, contentType: hdrs['content-type'] || '' };
}

function dechunk(buf) {
  const parts = [];
  let i = 0;
  while (i < buf.length) {
    const nl = buf.indexOf('\r\n', i);
    if (nl < 0) break;
    const size = parseInt(buf.subarray(i, nl).toString('latin1'), 16);
    if (!size) break;
    parts.push(buf.subarray(nl + 2, nl + 2 + size));
    i = nl + 2 + size + 2;
  }
  return Buffer.concat(parts);
}

async function get(base, path, params, bookID) {
  const withSign = { ...params };
  withSign.sign = sign(withSign);
  const url = base + path + '?' + queryEncode(withSign);
  assertHost(url);
  const res = await qimaoFetch(url, bookID);
  if (res.status !== 200) throw new QimaoError(`七猫服务返回 HTTP ${res.status}`);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new QimaoError('七猫返回数据无法解析');
  }
}

function strOf(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return '';
}
function intOf(v) {
  if (typeof v === 'number') return Math.trunc(v);
  const n = parseInt(strOf(v), 10);
  return Number.isFinite(n) ? n : 0;
}

export function parseQimaoInput(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/qimao\.com\/shuku\/(\d+)/) || s.match(/wtzw\.com\/article-detail\/(\d+)/);
  if (m) return m[1];
  return null;
}

export async function qimaoBook(bookId) {
  const data = await get(
    'https://api-bc.wtzw.com',
    '/api/v4/book/detail',
    { id: bookId, imei_ip: '2937357107', teeny_mode: '0' },
    bookId
  );
  const b = data && data.data && data.data.book;
  if (!b) throw new QimaoError('书籍不存在', 404);
  const catalog = await get(
    'https://api-ks.wtzw.com',
    '/api/v1/chapter/chapter-list',
    { chapter_ver: '0', id: bookId },
    bookId
  );
  const lists = (catalog && catalog.data && catalog.data.chapter_lists) || [];
  if (!lists.length) throw new QimaoError('书籍不存在或目录为空', 404);
  const chapters = lists.map((item, i) => ({
    id: strOf(item.id),
    title: strOf(item.title),
    sort: intOf(item.chapter_sort),
    _i: i,
  }));
  chapters.sort((a, b) => (a.sort !== b.sort ? a.sort - b.sort : a._i - b._i));
  if (!chapters.length) throw new QimaoError('书籍不存在或目录为空', 404);
  return {
    platform: 'qimao',
    bookId: strOf(b.id) || bookId,
    title: strOf(b.title) || bookId,
    author: strOf(b.author) || '佚名',
    chapters: chapters.map(({ id, title }) => ({ id, title })),
  };
}

export async function qimaoChapters(book, startIdx, endIdx) {
  const data = await get(
    'https://api-bc.wtzw.com',
    '/api/v1/book/download',
    { id: book.bookId, source: '1', type: '2', is_vip: '1' },
    book.bookId
  );
  const link = strOf(data && data.data && data.data.link);
  if (!link) throw new QimaoError('七猫下载地址为空');
  assertHost(link);
  const res = await qimaoFetch(link, '');
  if (res.status !== 200) throw new QimaoError(`七猫下载包返回 HTTP ${res.status}`);
  const zipBytes = Buffer.from(await res.arrayBuffer());
  const map = unzipChapters(zipBytes);
  const slice = book.chapters.slice(startIdx, endIdx + 1);
  const out = [];
  for (const ch of slice) {
    const text = map[ch.id];
    if (text === undefined || !String(text).trim()) {
      throw new QimaoError(`章节未能获取全文：${ch.title}`);
    }
    out.push({ title: ch.title, text: String(text) });
  }
  return out;
}
