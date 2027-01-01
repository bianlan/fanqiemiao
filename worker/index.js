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
table{border-collapse:collapse;width:100%;margin:8px 0 16px}
th,td{border:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f6f6f6}
h2{margin-top:28px;font-size:1.2em}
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
</form>

<h2>接口测试</h2>
<p>使用上面填写的链接和章节范围，在页面内直接调用接口并查看结果，不会跳转页面。登录后的 Cookie 会自动带上。</p>
<p>
<button type="button" id="testCount">测试章节总数接口</button>
<button type="button" id="testDownload">测试下载接口</button>
</p>
<div id="testResult" hidden>
<p id="testStatus"></p>
<p>请求地址：<code id="testUrl"></code></p>
<pre id="testBody"></pre>
<p id="testSave" hidden><a id="testSaveLink" download>保存返回的 TXT</a></p>
</div>
<script>
(function () {
  var form = document.querySelector('form[action="/api/download"]');
  var box = document.getElementById('testResult');
  var statusEl = document.getElementById('testStatus');
  var urlEl = document.getElementById('testUrl');
  var bodyEl = document.getElementById('testBody');
  var saveP = document.getElementById('testSave');
  var saveA = document.getElementById('testSaveLink');
  var lastBlobUrl = null;

  function value(name) {
    var el = form.elements[name];
    return el ? String(el.value || '').trim() : '';
  }

  function show(status, text, cls) {
    box.hidden = false;
    statusEl.textContent = status;
    statusEl.className = cls || '';
    bodyEl.textContent = text;
  }

  function resetSave() {
    saveP.hidden = true;
    if (lastBlobUrl) { URL.revokeObjectURL(lastBlobUrl); lastBlobUrl = null; }
  }

  function filenameFrom(disposition) {
    if (!disposition) return 'download.txt';
    var m = /filename\\*=UTF-8''([^;]+)/i.exec(disposition);
    if (m) { try { return decodeURIComponent(m[1]); } catch (e) {} }
    m = /filename="([^"]+)"/i.exec(disposition);
    return m ? m[1] : 'download.txt';
  }

  async function run(kind) {
    resetSave();
    var bookUrl = value('url');
    if (!bookUrl) { urlEl.textContent = ''; show('请先填写小说链接', '', 'err'); return; }
    var params = new URLSearchParams();
    params.set('url', bookUrl);
    var path = '/api/chapters';
    if (kind === 'download') {
      path = '/api/download';
      if (value('start')) params.set('start', value('start'));
      if (value('end')) params.set('end', value('end'));
    }
    var target = path + '?' + params.toString();
    urlEl.textContent = target;
    show('请求中…', '');
    var started = Date.now();
    try {
      var res = await fetch(target, { credentials: 'same-origin', cache: 'no-store' });
      var ms = Date.now() - started;
      var type = res.headers.get('Content-Type') || '';
      var text = await res.text();
      var summary = 'HTTP ' + res.status + ' ' + (res.ok ? '成功' : '失败') + '，耗时 ' + ms + ' ms，类型 ' + type;
      if (kind === 'count' && res.ok) {
        try {
          var data = JSON.parse(text);
          summary += '，章节总数 ' + data.total;
          text = JSON.stringify(data, null, 2);
        } catch (e) {}
      }
      if (kind === 'download' && res.ok) {
        var bytes = new TextEncoder().encode(text).length;
        summary += '，大小 ' + bytes + ' 字节';
        var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        lastBlobUrl = URL.createObjectURL(blob);
        saveA.href = lastBlobUrl;
        saveA.download = filenameFrom(res.headers.get('Content-Disposition'));
        saveP.hidden = false;
        if (text.length > 4000) {
          text = text.slice(0, 4000) + '\\n\\n……（内容较长，这里只显示前 4000 个字符，完整内容请点下方保存）';
        }
      } else if (!res.ok) {
        try { text = JSON.stringify(JSON.parse(text), null, 2); } catch (e) {}
      }
      show(summary, text, res.ok ? '' : 'err');
    } catch (err) {
      show('请求失败：' + (err && err.message ? err.message : String(err)), '', 'err');
    }
  }

  document.getElementById('testCount').addEventListener('click', function () { run('count'); });
  document.getElementById('testDownload').addEventListener('click', function () { run('download'); });
})();
</script>`);
}

function docsPage() {
  return pageShell('接口说明', `
<nav><a href="/download">下载</a><a href="/docs">接口说明</a><a href="/logout">退出</a></nav>
<h1>接口说明</h1>
<p>基址：<code>https://txt.qingyi01.org</code>。所有页面和接口都必须带 API Key，否则无法访问。</p>

<h2>一、鉴权</h2>
<p>API Key 放在下面任意一处即可：</p>
<table>
<tr><th>方式</th><th>写法</th><th>适用场景</th></tr>
<tr><td>查询参数</td><td><code>?api_key=&lt;API Key&gt;</code>，也接受 <code>api-key</code></td><td>浏览器直接打开下载链接</td></tr>
<tr><td>请求头</td><td><code>X-API-Key: &lt;API Key&gt;</code></td><td>程序调用</td></tr>
<tr><td>请求头</td><td><code>Authorization: Bearer &lt;API Key&gt;</code></td><td>程序调用</td></tr>
<tr><td>登录 Cookie</td><td>在首页输入 API Key，提交 <code>POST /login</code></td><td>浏览器使用页面，登录后 7 天内有效</td></tr>
</table>
<p>不带 API Key 或 API Key 错误时：用浏览器打开页面只会看到 API Key 输入页；调用接口返回 HTTP 401，内容为 <code>{"code":401,"message":"api key required"}</code>。打开 <code>/logout</code> 会清除登录 Cookie。</p>

<h2>二、下载接口</h2>
<pre>GET /api/download</pre>
<table>
<tr><th>参数</th><th>必填</th><th>默认值</th><th>说明</th></tr>
<tr><td><code>url</code></td><td>是</td><td>无</td><td>小说链接，也可用别名 <code>book_url</code>。不传或为空时返回 400 <code>url required</code>。<br>
支持的链接：<br>
番茄：<code>https://fanqienovel.com/page/&lt;书籍ID&gt;</code>，以及 <code>changdunovel.com</code>、<code>fqnovel.com</code> 的分享链接，也可以直接填番茄的数字书籍 ID。<br>
七猫：<code>https://www.qimao.com/shuku/&lt;书籍ID&gt;</code>。</td></tr>
<tr><td><code>start</code></td><td>否</td><td>1</td><td>起始章，从 1 开始计数，包含该章。不传或留空时从第 1 章开始；传了就从指定章节开始。必须是大于等于 1 的整数，否则返回 400 <code>invalid start</code>。</td></tr>
<tr><td><code>end</code></td><td>否</td><td>最后一章</td><td>结束章，从 1 开始计数，包含该章。不传或留空时一直下载到最后一章；传了就下载到指定章节为止。必须是大于等于 1 的整数，否则返回 400 <code>invalid end</code>。</td></tr>
<tr><td><code>api_key</code></td><td>是</td><td>无</td><td>API Key。也可以改用上面的请求头或登录 Cookie 传递。</td></tr>
</table>

<h2>三、start 和 end 的组合</h2>
<table>
<tr><th>start</th><th>end</th><th>下载范围</th></tr>
<tr><td>不传</td><td>不传</td><td>全书，从第 1 章到最后一章</td></tr>
<tr><td>不传</td><td>传，例如 <code>end=10</code></td><td>第 1 章到第 10 章</td></tr>
<tr><td>传，例如 <code>start=5</code></td><td>不传</td><td>第 5 章到最后一章</td></tr>
<tr><td>传，例如 <code>start=5</code></td><td>传，例如 <code>end=10</code></td><td>第 5 章到第 10 章，两章都包含</td></tr>
<tr><td>传，例如 <code>start=3</code></td><td>传相同值 <code>end=3</code></td><td>只下载第 3 章</td></tr>
</table>
<p>章节序号按目录顺序从 1 开始。<code>end</code> 小于 <code>start</code> 时返回 400；<code>start</code> 或 <code>end</code> 大于总章数时返回 416，并在返回内容里给出 <code>total</code>（总章数）。</p>

<h2>四、返回结果</h2>
<p>成功时返回 HTTP 200，类型为 <code>text/plain; charset=utf-8</code>，以 TXT 附件下载，文件名格式为 <code>书名 作者 [书籍ID].txt</code>。文件开头是标题和作者，之后依次是各章的章节标题和正文。</p>
<p>如果某一章拿不到完整正文，整个请求会失败并返回 502，不会把试读片段当作成功结果返回。</p>

<h2>五、示例</h2>
<pre># 下载全书（start、end 都不传）
curl -L -o book.txt -H "X-API-Key: &lt;API Key&gt;" \
  "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728"

# 只下载第 62 章
curl -L -o ch62.txt -H "X-API-Key: &lt;API Key&gt;" \
  "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728&amp;start=62&amp;end=62"

# 从第 60 章下载到最后一章（不传 end）
curl -L -o tail.txt -H "X-API-Key: &lt;API Key&gt;" \
  "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728&amp;start=60"

# 下载第 1 章到第 10 章（不传 start），API Key 放在查询参数里
curl -L -o head.txt \
  "https://txt.qingyi01.org/api/download?api_key=&lt;API Key&gt;&amp;url=https://fanqienovel.com/page/7620320781121096728&amp;end=10"

# 七猫：下载第 700 章到第 712 章
curl -L -o range.txt -H "Authorization: Bearer &lt;API Key&gt;" \
  "https://txt.qingyi01.org/api/download?book_url=https://www.qimao.com/shuku/1784901&amp;start=700&amp;end=712"</pre>

<h2>六、错误码</h2>
<table>
<tr><th>HTTP</th><th>返回内容</th><th>含义</th></tr>
<tr><td>400</td><td><code>url required</code></td><td>没有传 <code>url</code></td></tr>
<tr><td>400</td><td><code>unsupported url</code></td><td>链接不是支持的番茄或七猫链接</td></tr>
<tr><td>400</td><td><code>invalid start</code> / <code>invalid end</code></td><td><code>start</code> 或 <code>end</code> 不是大于等于 1 的整数</td></tr>
<tr><td>400</td><td><code>end must be greater than or equal to start</code></td><td><code>end</code> 小于 <code>start</code></td></tr>
<tr><td>401</td><td><code>api key required</code></td><td>没有提供 API Key，或 API Key 错误</td></tr>
<tr><td>404</td><td>书籍不存在</td><td>找不到这本书</td></tr>
<tr><td>416</td><td><code>range beyond last chapter</code>，附带 <code>total</code></td><td><code>start</code> 或 <code>end</code> 超过最后一章</td></tr>
<tr><td>502</td><td>上游失败说明</td><td>获取目录、正文或解密失败，或某一章拿不到完整正文</td></tr>
</table>

<h2>七、章节总数接口</h2>
<pre>GET /api/chapters</pre>
<p>返回该链接小说的章节总数。也可以用路径 <code>/api/chapter-count</code>，两者完全相同。</p>
<table>
<tr><th>参数</th><th>必填</th><th>默认值</th><th>说明</th></tr>
<tr><td><code>url</code></td><td>是</td><td>无</td><td>小说链接，也可用别名 <code>book_url</code>。支持的链接与下载接口相同。不传或为空时返回 400 <code>url required</code>。</td></tr>
<tr><td><code>api_key</code></td><td>是</td><td>无</td><td>API Key。也可以改用请求头或登录 Cookie 传递。</td></tr>
</table>
<p>计数标准和下载接口一致：两个接口读取同一份目录，按同样的顺序编号，章节序号从 1 开始。因此这里返回的 <code>total</code>，就是下载接口里 <code>start</code> 和 <code>end</code> 能取到的最大章节号。下载接口在章节超出范围时返回的 416 里附带的 <code>total</code>，也是同一个数。</p>
<p>成功时返回 HTTP 200，类型为 <code>application/json</code>：</p>
<pre>{
  "code": 0,
  "platform": "fanqie",
  "book_id": "7620320781121096728",
  "title": "转生红龙的我能力没有上限！",
  "author": "白发的精灵",
  "total": 66
}</pre>
<table>
<tr><th>字段</th><th>说明</th></tr>
<tr><td><code>code</code></td><td>成功时为 0</td></tr>
<tr><td><code>platform</code></td><td>书源：<code>fanqie</code> 为番茄，<code>qimao</code> 为七猫</td></tr>
<tr><td><code>book_id</code></td><td>书籍 ID</td></tr>
<tr><td><code>title</code></td><td>书名</td></tr>
<tr><td><code>author</code></td><td>作者</td></tr>
<tr><td><code>total</code></td><td>章节总数</td></tr>
</table>
<pre># 查询章节总数
curl -H "X-API-Key: &lt;API Key&gt;" \
  "https://txt.qingyi01.org/api/chapters?url=https://fanqienovel.com/page/7620320781121096728"</pre>
<p>错误码与下载接口相同：401 表示没有提供 API Key 或 API Key 错误；400 表示没有传 <code>url</code> 或链接不支持；404 表示找不到这本书；502 表示获取目录失败。</p>

<h2>八、页面</h2>
<p>登录后可以打开：</p>
<ul>
<li><code>/download</code>：填写小说链接和可选的起始章、结束章，下载 TXT。起始章留空时为 1，结束章留空时为最后一章。</li>
<li><code>/download</code> 页面下方的「接口测试」：用页面上填写的链接和章节范围，直接测试章节总数接口和下载接口，页面会显示 HTTP 状态码、耗时和返回内容；下载成功时可以保存返回的 TXT。</li>
<li><code>/docs</code>：本页。</li>
</ul>`);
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

// Chapter count uses the same catalog and ordering as /api/download:
// resolveBook() builds book.chapters, and download treats chapters.length as total.
async function handleChapterCount(url) {
  const rawUrl = url.searchParams.get('url') || url.searchParams.get('book_url') || '';
  if (!rawUrl.trim()) return json(400, { code: 400, message: 'url required' });
  let book;
  try {
    book = await resolveBook(rawUrl);
  } catch (err) {
    const status = err.status || (err instanceof FanqieError || err instanceof QimaoError ? err.status : 502);
    const code = status === 404 ? 404 : status === 400 ? 400 : 502;
    return json(code, { code, message: err.message || 'upstream failure' });
  }
  return json(200, {
    code: 0,
    platform: book.platform,
    book_id: String(book.bookId),
    title: book.title,
    author: book.author,
    total: book.chapters.length,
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
      if (request.method === 'GET' && (path === '/api/chapters' || path === '/api/chapter-count')) return await handleChapterCount(url);
      return json(404, { code: 404, message: 'not found' });
    } catch (err) {
      console.error(JSON.stringify({ message: 'request failed', error: err && err.message ? err.message : String(err) }));
      return json(502, { code: 502, message: 'upstream failure' });
    }
  },
};
