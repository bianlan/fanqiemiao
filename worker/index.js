/**
 * fanqiemiao Worker: API-key gate, download pages, and novel download API.
 */
import { timingSafeEqual, createHash } from 'node:crypto';
import { safeFilename } from './qimao-sign.js';
import {
  FanqieError,
  fanqieBook,
  fanqieChapters,
  parseFanqieInput,
  resolveFanqieId,
} from './fanqie.js';
import { QimaoError, parseQimaoInput, qimaoBook, qimaoChapters } from './qimao.js';

const COOKIE = 'fqm_key';

function json(status, obj, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

function html(status, body, extra = {}) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

function digest(value) {
  return createHash('sha256').update(String(value), 'utf8').digest();
}

function safeEqual(a, b) {
  const left = digest(a);
  const right = digest(b);
  return timingSafeEqual(left, right);
}

function configuredKey(env) {
  const key = env && env.API_KEY != null ? String(env.API_KEY) : '';
  return key;
}

function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return '';
}

function presentedKey(request, url) {
  const q = url.searchParams.get('api_key') || url.searchParams.get('api-key') || '';
  if (q) return q;
  const header = request.headers.get('X-API-Key') || '';
  if (header) return header;
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return readCookie(request, COOKIE);
}

function authorized(request, url, env) {
  const expected = configuredKey(env);
  if (!expected) return false;
  const got = presentedKey(request, url);
  if (!got) return false;
  return safeEqual(got, expected);
}

function wantsHtml(request) {
  const accept = request.headers.get('Accept') || '';
  const dest = request.headers.get('Sec-Fetch-Dest') || '';
  return dest === 'document' || accept.includes('text/html');
}

function cookieHeader(value, request, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function pageShell(title, body) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
body{font-family:sans-serif;max-width:720px;margin:40px auto;padding:0 16px;line-height:1.6;color:#222}
label{display:block;margin:12px 0 4px}
input{width:100%;padding:8px;box-sizing:border-box}
button{margin-top:16px;padding:8px 16px}
nav a{margin-right:12px}
pre{white-space:pre-wrap;background:#f6f6f6;padding:12px}
.err{color:#a00}
</style></head><body>${body}</body></html>`;
}

function loginPage(message) {
  return pageShell('需要 API Key', `
<h1>需要 API Key</h1>
<p>此服务未公开。请输入 API Key 后继续。</p>
${message ? `<p class="err">${message}</p>` : ''}
<form method="POST" action="/login">
<label>API Key</label>
<input type="password" name="api_key" autocomplete="current-password" required>
<button type="submit">进入</button>
</form>`);
}

function downloadPage() {
  return pageShell('下载小说', `
<nav><a href="/download">下载</a><a href="/docs">接口说明</a><a href="/logout">退出</a></nav>
<h1>下载小说</h1>
<form method="GET" action="/api/download">
<label>小说链接或番茄书籍 ID</label>
<input name="url" required placeholder="https://fanqienovel.com/page/... 或 https://www.qimao.com/shuku/...">
<label>起始章（可选，从 1 开始）</label>
<input name="start" inputmode="numeric" placeholder="默认 1">
<label>结束章（可选，含该章）</label>
<input name="end" inputmode="numeric" placeholder="默认最后一章">
<button type="submit">下载 TXT</button>
</form>`);
}

function docsPage() {
  return pageShell('接口说明', `
<nav><a href="/download">下载</a><a href="/docs">接口说明</a><a href="/logout">退出</a></nav>
<h1>接口说明</h1>
<p>完整说明见仓库中的 API.md。基址：<code>https://txt.qingyi01.org</code></p>
<pre>GET /api/download?url=小说链接&amp;start=1&amp;end=10
请求头：X-API-Key: &lt;API_KEY&gt;
或 Authorization: Bearer &lt;API_KEY&gt;
或查询参数 api_key</pre>
<p>start / end 可省略。省略时从第 1 章下载到最后一章。成功时返回 TXT 附件。</p>`);
}

function parseBound(raw, name) {
  if (raw == null || String(raw).trim() === '') return { ok: true, value: null };
  const s = String(raw).trim();
  if (!/^\d+$/.test(s)) return { ok: false, message: `invalid ${name}` };
  const n = Number(s);
  if (!Number.isInteger(n) || n < 1) return { ok: false, message: `invalid ${name}` };
  return { ok: true, value: n };
}

function contentDisposition(filename) {
  const fallback = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function buildTxt(book, chapters) {
  let sb = '';
  sb += '标题: ' + book.title + '\n';
  sb += '作者: ' + book.author + '\n\n';
  for (const ch of chapters) {
    sb += ch.title + '\n\n';
    sb += ch.text.replace(/\r\n/g, '\n').trim() + '\n\n';
  }
  return sb;
}

async function resolveBook(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) throw Object.assign(new Error('url required'), { status: 400 });
  const qid = parseQimaoInput(input);
  if (qid) return qimaoBook(qid);
  const fanqie = parseFanqieInput(input);
  if (fanqie) {
    const id = fanqie.kind === 'id' ? fanqie.id : await resolveFanqieId(input);
    if (!id) throw new FanqieError('书籍不存在', 404);
    return fanqieBook(id);
  }
  if (/^\d+$/.test(input)) {
    if (input.length >= 10) return fanqieBook(input);
    return qimaoBook(input);
  }
  throw Object.assign(new Error('unsupported url'), { status: 400 });
}

async function handleDownload(url) {
  const rawUrl = url.searchParams.get('url') || url.searchParams.get('book_url') || '';
  if (!rawUrl.trim()) return json(400, { code: 400, message: 'url required' });
  const startP = parseBound(url.searchParams.get('start'), 'start');
  const endP = parseBound(url.searchParams.get('end'), 'end');
  if (!startP.ok) return json(400, { code: 400, message: startP.message });
  if (!endP.ok) return json(400, { code: 400, message: endP.message });

  let book;
  try {
    book = await resolveBook(rawUrl);
  } catch (err) {
    const status = err.status || (err instanceof FanqieError || err instanceof QimaoError ? err.status : 502);
    const code = status === 404 ? 404 : status === 400 ? 400 : 502;
    return json(code, { code, message: err.message || 'upstream failure' });
  }

  const total = book.chapters.length;
  const start = startP.value == null ? 1 : startP.value;
  const end = endP.value == null ? total : endP.value;
  if (end < start) return json(400, { code: 400, message: 'end must be greater than or equal to start' });
  if (start > total || end > total) return json(416, { code: 416, message: 'range beyond last chapter', total });

  let chapters;
  try {
    if (book.platform === 'qimao') chapters = await qimaoChapters(book, start - 1, end - 1);
    else chapters = await fanqieChapters(book.bookId, book.chapters.slice(start - 1, end));
  } catch (err) {
    return json(502, { code: 502, message: err.message || 'upstream failure' });
  }
  if (!chapters.length || chapters.length !== end - start + 1) {
    return json(502, { code: 502, message: 'chapter range incomplete' });
  }

  const filename = `${safeFilename(book.title)} ${safeFilename(book.author)} [${safeFilename(book.bookId)}].txt`;
  return new Response(buildTxt(book, chapters), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': contentDisposition(filename),
      'Cache-Control': 'no-store',
    },
  });
}

async function readLoginKey(request) {
  const type = request.headers.get('Content-Type') || '';
  const text = await request.text();
  if (type.includes('application/json')) {
    try {
      const obj = JSON.parse(text || '{}');
      return String(obj.api_key || obj['api-key'] || '');
    } catch {
      return '';
    }
  }
  const params = new URLSearchParams(text);
  return params.get('api_key') || params.get('api-key') || '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/logout') {
      return new Response(null, {
        status: 302,
        headers: { Location: '/', 'Set-Cookie': cookieHeader('', request, 0), 'Cache-Control': 'no-store' },
      });
    }

    if (path === '/login' && request.method === 'POST') {
      const expected = configuredKey(env);
      const got = await readLoginKey(request);
      if (!expected || !got || !safeEqual(got, expected)) {
        if (wantsHtml(request) || (request.headers.get('Content-Type') || '').includes('application/x-www-form-urlencoded')) {
          return html(401, loginPage('API Key 不正确'));
        }
        return json(401, { code: 401, message: 'api key required' });
      }
      return new Response(null, {
        status: 302,
        headers: { Location: '/download', 'Set-Cookie': cookieHeader(expected, request, 60 * 60 * 24 * 7), 'Cache-Control': 'no-store' },
      });
    }

    const ok = authorized(request, url, env);
    if (!ok) {
      if (request.method === 'GET' && (path === '/' || wantsHtml(request))) {
        return html(401, loginPage(''));
      }
      return json(401, { code: 401, message: 'api key required' });
    }

    try {
      if (request.method === 'GET' && (path === '/' || path === '/download')) return html(200, downloadPage());
      if (request.method === 'GET' && path === '/docs') return html(200, docsPage());
      if (request.method === 'GET' && path === '/api/download') return await handleDownload(url);
      return json(404, { code: 404, message: 'not found' });
    } catch (err) {
      console.error(JSON.stringify({ message: 'request failed', error: err && err.message ? err.message : String(err) }));
      return json(502, { code: 502, message: 'upstream failure' });
    }
  },
};
