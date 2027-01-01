/**
 * Fanqie (番茄) client for Workers.
 * Chapter list comes from the public web directory API used by the Tomato kernel.
 * Full chapter text uses the anonymous App protocol the kernel itself uses:
 * device_register → registerkey → batch_full → AES decrypt.
 * Locked web previews are rejected; a short preview is never returned as success.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { aesCbcDecrypt, gzipBody, signRequest, ttEncrypt } from './fanqie-sign.js';
import { createCipheriv } from 'node:crypto';

const AID = '1967';
const VERSION_NAME = '6.1.7.32';
const VERSION_CODE = '61732';
const PKG = 'com.dragon.read';
const CHANNEL = 'xiaomi_1967_64';
const MODEL = '23127PN0CC';
const BRAND = 'Xiaomi';
const OS_VERSION = '14';
const OS_API = '34';
const BUILD = 'UKQ1.230804.001';
const REGISTER_HOST = 'https://log5-applog-lq.fqnovel.com';
const READING_HOST = 'https://reading.snssdk.com';
const CONTENT_HOST = 'https://api5-normal-sinfonlinec.fqnovel.com';
const REGISTER_KEY = Buffer.from('ac25c67ddd8f38c1b37a2348828e222e', 'hex');
const UA =
  `${PKG}/${VERSION_CODE} (Linux; U; Android ${OS_VERSION}; zh_CN; ${MODEL}; Build/${BUILD}; ` +
  'Cronet/TTNetVersion:8d40f833 2026-03-03 QuicVersion:21ac1950 2025-11-18)';

const ALLOWED_HOSTS = new Set([
  'fanqienovel.com',
  'www.fanqienovel.com',
  'changdunovel.com',
  'www.changdunovel.com',
  'fqnovel.com',
  'www.fqnovel.com',
  'log.snssdk.com',
  'log5-applog-lq.fqnovel.com',
  'reading.snssdk.com',
  'api5-normal-sinfonlinec.fqnovel.com',
  'api5-normal-sinfonlinea.fqnovel.com',
]);

export class FanqieError extends Error {
  constructor(message, status = 502, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

function assertAllowed(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new FanqieError('blocked upstream', 502);
  if (!ALLOWED_HOSTS.has(u.hostname)) throw new FanqieError('blocked upstream host', 502);
}

async function upstream(url, opts = {}) {
  assertAllowed(url);
  const res = await fetch(url, { ...opts, redirect: 'manual' });
  return res;
}

function pkcs7(data) {
  const pad = 16 - (data.length % 16);
  return Buffer.concat([data, Buffer.alloc(pad, pad)]);
}
function aesEncrypt(plain, key, iv) {
  const c = createCipheriv('aes-128-cbc', key, iv);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(pkcs7(plain)), c.final()]);
}

function devicePairs(device) {
  return [
    ['iid', device.installId],
    ['device_id', device.deviceId],
    ['ac', 'wifi'],
    ['channel', CHANNEL],
    ['aid', AID],
    ['app_name', 'novelapp'],
    ['cdid', device.cdid],
    ['version_code', VERSION_CODE],
    ['version_name', VERSION_NAME],
    ['device_platform', 'android'],
    ['os', 'android'],
    ['ssmix', 'a'],
    ['device_type', MODEL],
    ['device_brand', BRAND],
    ['language', 'zh'],
    ['os_api', OS_API],
    ['os_version', OS_VERSION],
    ['manifest_version_code', VERSION_CODE],
    ['resolution', '1200*2670'],
    ['dpi', '460'],
    ['update_version_code', VERSION_CODE],
    ['host_abi', 'arm64-v8a'],
    ['dragon_device_type', 'phone'],
    ['pv_player', VERSION_CODE],
    ['compliance_status', '0'],
    ['need_personal_recommend', '1'],
    ['player_so_load', '1'],
    ['is_android_pad_screen', '0'],
    ['openudid', device.openudid],
  ];
}

function registerBody(identity, nowMs) {
  const header = {
    display_name: '番茄免费小说',
    update_version_code: 61732,
    manifest_version_code: 61732,
    app_version_minor: VERSION_NAME,
    aid: 1967,
    channel: CHANNEL,
    package: PKG,
    app_version: VERSION_NAME,
    version_code: 61732,
    os: 'Android',
    os_version: OS_VERSION,
    os_api: 34,
    device_model: MODEL,
    device_brand: BRAND,
    device_manufacturer: BRAND,
    cpu_abi: 'arm64-v8a',
    language: 'zh',
    timezone: 8,
    access: 'wifi',
    region: 'CN',
    tz_name: 'Asia/Shanghai',
    tz_offset: 28800,
    cdid: identity.cdid,
    openudid: identity.openudid,
    clientudid: identity.clientudid,
    ipv6_list: [],
    sim_serial_number: [],
    oaid: {
      req_id: identity.oaid,
      hw_id_version_code: '0',
      take_ms: '6',
      is_track_limited: 'false',
      query_times: '1',
      id: identity.oaid,
      time: String(nowMs - 200),
    },
    oaid_may_support: true,
    req_id: identity.reqId,
    device_platform: 'android',
    guest_mode: 0,
    is_system_app: 0,
    sdk_flavor: 'china',
    device_id: '0',
    install_id: '0',
  };
  const plain = Buffer.from(
    JSON.stringify({ magic_tag: 'ss_app_log', header, _gen_time: nowMs }),
    'utf8'
  );
  return ttEncrypt(gzipBody(plain));
}

let cached = null;

async function registerDevice() {
  const identity = {
    cdid: randomUUID(),
    openudid: randomBytes(8).toString('hex'),
    clientudid: randomUUID(),
    oaid: randomUUID(),
    reqId: randomUUID(),
  };
  const nowMs = Date.now();
  const body = registerBody(identity, nowMs);
  const url = `${REGISTER_HOST}/service/2/device_register/?req_id=${identity.reqId}&tt_data=a`;
  const res = await upstream(url, {
    method: 'POST',
    headers: {
      'User-Agent': UA,
      'Content-Type': 'application/octet-stream;tt-data=a',
      'log-encode-type': 'gzip',
      'sdk-version': '2',
      'passport-sdk-version': '5051452',
      'x-vc-bdturing-sdk-version': '4.0.3.cn',
      'x-ss-dp': AID,
      'X-SS-STUB': createHash('md5').update(body).digest('hex').toUpperCase(),
    },
    body,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new FanqieError('番茄设备注册失败');
  }
  const deviceId = String(json.device_id_str || json.device_id || '');
  const installId = String(json.install_id_str || json.install_id || '');
  if (!deviceId || deviceId === '0' || !installId || installId === '0') {
    throw new FanqieError('番茄设备注册未返回有效设备号');
  }
  return { deviceId, installId, cdid: identity.cdid, openudid: identity.openudid };
}

async function signedSend(host, path, device, extra, body) {
  const pairs = devicePairs(device).concat(extra || []);
  const signed = signRequest(path, pairs, device.deviceId, VERSION_NAME, body);
  const url = `${host}${path}?${signed.query}`;
  const headers = {
    'User-Agent': UA,
    'x-ss-dp': AID,
    lc: '101',
    Cookie: `store-region=; store-region-src=; install_id=${device.installId}; ttreq=`,
    'x-reading-request': `${Date.now()}-${randomBytes(4).readUInt32BE(0) % 2147483647}`,
    ...signed.headers,
  };
  const res = await upstream(url, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body || undefined,
  });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, buf };
}

async function registerContentKey(device) {
  const plain = Buffer.alloc(16);
  plain.writeBigUInt64LE(BigInt(device.deviceId), 0);
  plain.writeBigUInt64LE(0n, 8);
  const iv = Buffer.from(randomUUID().replace(/-/g, '').slice(0, 16), 'ascii');
  const content = Buffer.concat([iv, aesEncrypt(plain, REGISTER_KEY, iv)]).toString('base64');
  const body = Buffer.from(JSON.stringify({ content, keyver: 0 }), 'utf8');
  const { status, buf } = await signedSend(READING_HOST, '/reading/crypt/registerkey', device, [], body);
  if (status !== 200 || !buf.length) throw new FanqieError('番茄正文密钥注册失败');
  let json;
  try {
    json = JSON.parse(buf.toString('utf8'));
  } catch {
    throw new FanqieError('番茄正文密钥响应无法解析');
  }
  const keyB64 = json && json.data && json.data.key;
  if (!keyB64) throw new FanqieError('番茄正文密钥注册未返回 key');
  const raw = Buffer.from(keyB64, 'base64');
  if (raw.length < 32) throw new FanqieError('番茄正文密钥长度异常');
  return aesCbcDecrypt(raw.subarray(16), REGISTER_KEY, raw.subarray(0, 16));
}

async function ensureSession(forceNew = false) {
  if (!forceNew && cached && cached.key) return cached;
  const device = await registerDevice();
  const key = await registerContentKey(device);
  cached = { device, key };
  return cached;
}

function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

export function markupToText(markup) {
  const paras = [];
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(markup))) {
    const text = decodeEntities(m[1].replace(/<[^>]+>/g, '')).replace(/\u3000/g, ' ').trim();
    if (text) paras.push(text);
  }
  if (!paras.length) {
    const text = decodeEntities(String(markup).replace(/<[^>]+>/g, '')).trim();
    if (text) return text;
  }
  return paras.join('\n');
}

function decryptChapter(contentB64, key, compressStatus) {
  const raw = Buffer.from(contentB64, 'base64');
  if (raw.length <= 16) throw new FanqieError('章节密文过短');
  let plain = aesCbcDecrypt(raw.subarray(16), key, raw.subarray(0, 16));
  if (compressStatus === 1 || (plain[0] === 0x1f && plain[1] === 0x8b)) {
    try {
      plain = gunzipSync(plain);
    } catch {
      /* some chapters are flagged compressed but are not */
    }
  }
  return plain.toString('utf8');
}

function findContentNode(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (typeof obj.content === 'string' && obj.content) return obj;
  if (Array.isArray(obj)) {
    for (const v of obj) {
      const got = findContentNode(v);
      if (got) return got;
    }
    return null;
  }
  for (const v of Object.values(obj)) {
    const got = findContentNode(v);
    if (got) return got;
  }
  return null;
}

export function parseFanqieInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^\d{6,}$/.test(s)) return { kind: 'id', id: s };
  let url;
  try {
    url = new URL(s);
  } catch {
    const m = s.match(/https?:\/\/\S+/);
    if (!m) return null;
    try {
      url = new URL(m[0]);
    } catch {
      return null;
    }
  }
  const host = url.hostname.toLowerCase();
  if (!['fanqienovel.com', 'www.fanqienovel.com', 'changdunovel.com', 'www.changdunovel.com', 'fqnovel.com', 'www.fqnovel.com'].includes(host)) {
    return null;
  }
  const qs = url.searchParams.get('book_id') || url.searchParams.get('bookId');
  if (qs && /^\d+$/.test(qs)) return { kind: 'id', id: qs };
  const page = url.pathname.match(/\/page\/(\d+)/);
  if (page) return { kind: 'id', id: page[1] };
  if (/^\/t\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return { kind: 'short', url: url.toString() };
  return null;
}

export async function resolveFanqieId(raw) {
  const parsed = parseFanqieInput(raw);
  if (!parsed) return null;
  if (parsed.kind === 'id') return parsed.id;
  let current = parsed.url;
  for (let i = 0; i < 6; i++) {
    assertAllowed(current);
    const res = await fetch(current, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0' } });
    const loc = res.headers.get('location');
    if (loc) {
      current = new URL(loc, current).toString();
      const again = parseFanqieInput(current);
      if (again && again.kind === 'id') return again.id;
      continue;
    }
    const again = parseFanqieInput(current);
    if (again && again.kind === 'id') return again.id;
    break;
  }
  return null;
}

export async function fanqieBook(bookId) {
  const pageUrl = `https://fanqienovel.com/page/${bookId}`;
  const dirUrl = `https://fanqienovel.com/api/reader/directory/detail?bookId=${bookId}`;
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
    Referer: pageUrl,
  };
  const [pageRes, dirRes] = await Promise.all([
    upstream(pageUrl, { headers: { ...headers, Accept: 'text/html' } }),
    upstream(dirUrl, { headers }),
  ]);
  if (pageRes.status === 404) throw new FanqieError('书籍不存在', 404);
  if (!dirRes.ok) throw new FanqieError('番茄目录获取失败', 502);
  const dir = await dirRes.json();
  const data = dir && dir.data ? dir.data : dir;
  const chapters = [];
  const volumes = (data && data.chapterListWithVolume) || [];
  for (const vol of volumes) {
    if (!Array.isArray(vol)) continue;
    for (const ch of vol) {
      const id = String(ch.itemId || ch.item_id || '');
      if (!id) continue;
      chapters.push({
        id,
        title: String(ch.title || id),
        locked: ch.isChapterLock === true || ch.isChapterLock === 'true',
      });
    }
  }
  if (!chapters.length && Array.isArray(data && data.allItemIds)) {
    for (const id of data.allItemIds) chapters.push({ id: String(id), title: String(id) });
  }
  if (!chapters.length) throw new FanqieError('书籍不存在或目录为空', 404);

  let title = bookId;
  let author = '佚名';
  if (pageRes.ok) {
    const html = await pageRes.text();
    const kw = html.match(/<meta name="keywords" content="([^",]+)"/);
    if (kw) title = decodeURIComponent(kw[1]).trim() || title;
    const state = html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});/);
    if (state) {
      try {
        const json = JSON.parse(state[1]);
        const page = json.page || json;
        if (page.bookName) title = String(page.bookName);
        if (page.author || page.authorName) author = String(page.author || page.authorName);
      } catch {
        /* keep keywords title */
      }
    }
    const authorMatch = html.match(/"author"\s*:\s*"([^"]+)"/);
    if (author === '佚名' && authorMatch) author = authorMatch[1];
  }
  return { platform: 'fanqie', bookId, title, author, chapters };
}

// Only the entry keyed by this chapter's own id is accepted. The batch endpoint
// sometimes returns just a subset of the requested ids; falling back to "any
// content node" would silently copy another chapter's text under this title.
function chapterNode(data, id) {
  if (!data || typeof data !== 'object') return null;
  if (data[id] && typeof data[id] === 'object') return data[id];
  return null;
}

function titleMatches(node, chapter) {
  if (!node || typeof node.title !== 'string' || !node.title.trim()) return true;
  const norm = (s) => String(s || '').replace(/\s+/g, '');
  return norm(node.title) === norm(chapter.title);
}

async function fetchBatch(session, bookId, ids) {
  const extra = [
    ['book_id', String(bookId)],
    ['item_ids', ids.join(',')],
    ['key_register_ts', '0'],
    ['req_type', '1'],
  ];
  const { status, buf } = await signedSend(CONTENT_HOST, '/reading/reader/batch_full/v', session.device, extra, null);
  if (status !== 200 || !buf.length) return null;
  let json;
  try {
    json = JSON.parse(buf.toString('utf8'));
  } catch {
    return null;
  }
  if (json.code && json.code !== 0) return { error: json.message || String(json.code), data: null };
  return { error: null, data: json.data || {} };
}

async function fetchOne(session, bookId, id) {
  const extra = [
    ['book_id', String(bookId)],
    ['item_id', String(id)],
  ];
  const { status, buf } = await signedSend(CONTENT_HOST, '/reading/reader/full/v', session.device, extra, null);
  if (status !== 200 || !buf.length) return null;
  try {
    const json = JSON.parse(buf.toString('utf8'));
    if (json.code && json.code !== 0) return null;
    return json.data || null;
  } catch {
    return null;
  }
}

// Short stories (番茄短篇, genre 8) come back from the chapter endpoint as a
// free preview only: free_para_nums < paragraphs_num. The full text is served
// anonymously by the story post endpoint, keyed by novel_data.relative_post_id.
function isTruncatedPreview(node, xhtml) {
  if (!node) return false;
  const total = Number(node.paragraphs_num);
  if (!Number.isFinite(total) || total <= 0) return false;
  const free = Number(node.free_para_nums);
  if (node.free_para_nums !== undefined && Number.isFinite(free) && free < total) return true;
  // batch_full omits free_para_nums; compare the paragraphs actually returned.
  const got = (String(xhtml || '').match(/<p\b/gi) || []).length;
  return got > 0 && got < total;
}

async function fetchStoryPost(session, postId) {
  const { status, buf } = await signedSend(CONTENT_HOST, '/reading/ugc/postdata/detail/v', session.device, [['post_id', String(postId)]], null);
  if (status !== 200 || !buf.length) return null;
  let json;
  try {
    json = JSON.parse(buf.toString('utf8'));
  } catch {
    return null;
  }
  if (json.code && json.code !== 0) return null;
  const data = json.data || {};
  let html = '';
  if (typeof data.content === 'string') {
    try {
      const inner = JSON.parse(data.content);
      html = (inner && inner.skeleton && inner.skeleton.data) || '';
    } catch {
      html = data.content;
    }
  }
  if (!html && Array.isArray(data.text_exts)) {
    html = data.text_exts.map((x) => `<p>${String((x && x.text) || '')}</p>`).join('');
  }
  const text = markupToText(html);
  return text || null;
}

export async function fanqieChapters(bookId, chapters) {
  const out = [];
  let session = await ensureSession(false);
  const batchSize = 20;
  for (let i = 0; i < chapters.length; i += batchSize) {
    const slice = chapters.slice(i, i + batchSize);
    let got = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await fetchBatch(session, bookId, slice.map((c) => c.id));
      if (result && result.data) {
        got = result.data;
        break;
      }
      session = await ensureSession(true);
    }
    if (!got) got = {};
    for (const ch of slice) {
      let node = chapterNode(got, ch.id);
      if (node && !titleMatches(node, ch)) node = null;
      const usable = (n) => n && n.content && n.content !== 'Invalid' && titleMatches(n, ch);
      if (!usable(node)) {
        node = null;
        for (let attempt = 0; attempt < 3 && !usable(node); attempt++) {
          if (attempt > 0) session = await ensureSession(true);
          const one = await fetchOne(session, bookId, ch.id);
          // Single fetch returns the chapter node itself; tolerate an id-keyed wrapper too.
          node = one && one.content ? one : chapterNode(one, ch.id);
          if (node && !titleMatches(node, ch)) node = null;
        }
      }
      const content = node && node.content;
      if (!content || content === 'Invalid') {
        throw new FanqieError(`章节未能获取全文：${ch.title}`);
      }
      let xhtml;
      try {
        xhtml = decryptChapter(content, session.key, Number(node.compress_status) || 0);
      } catch (err) {
        throw new FanqieError(`章节解密失败：${ch.title}`);
      }
      let text = markupToText(xhtml);
      if (!text || text.length < 20) {
        throw new FanqieError(`章节正文不完整：${ch.title}`);
      }
      if (isTruncatedPreview(node, xhtml)) {
        const postId = node.novel_data && node.novel_data.relative_post_id;
        let full = null;
        if (postId && String(postId) !== '0') {
          for (let attempt = 0; attempt < 2 && !full; attempt++) {
            try {
              full = await fetchStoryPost(session, postId);
            } catch {
              full = null;
            }
          }
        }
        // The post must extend the preview; otherwise treat it as unavailable.
        const head = text.replace(/\s+/g, '').slice(0, 20);
        if (full && full.replace(/\s+/g, '').length > text.replace(/\s+/g, '').length && (!head || full.replace(/\s+/g, '').includes(head.slice(0, 10)))) {
          text = full;
        } else {
          throw new FanqieError(`章节只返回了试读片段：${ch.title}`);
        }
      }
      // Locked web pages only expose a short preview. A locked chapter must come back as full text.
      if (ch.locked && text.length < 400) {
        throw new FanqieError(`锁定章节仍是试读片段：${ch.title}`);
      }
      out.push({ title: ch.title, text });
    }
  }
  return out;
}
