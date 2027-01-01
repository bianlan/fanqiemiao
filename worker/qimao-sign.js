/**
 * Qimao signing. Algorithm copied unchanged from server/qimao-sign.js.
 */
import { createHash } from 'node:crypto';

const SIGN_KEY = 'd3dGiJc651gSQ8w1';
const VERSIONS = [
  '73720', '73700', '73620', '73600', '73500', '73420', '73400',
  '73328', '73325', '73320', '73300', '73220', '73200', '73100',
  '73000', '72900', '72820', '72800', '70720', '62010', '62112',
];

export function sign(params) {
  let joined = '';
  for (const key of Object.keys(params).sort()) {
    joined += key + '=' + (params[key] ?? '');
  }
  return createHash('md5').update(joined + SIGN_KEY, 'utf8').digest('hex');
}

export function stableHash(s) {
  let h = 0;
  for (const ch of String(s)) {
    const cp = ch.codePointAt(0);
    h = (Math.imul(h, 31) + cp) >>> 0;
  }
  return h | 0;
}

export function requestHeaders(bookID = '') {
  let h = 0;
  if (bookID) h = stableHash(bookID);
  const idx = Math.abs(h) % VERSIONS.length;
  const headers = {
    AUTHORIZATION: '',
    'app-version': VERSIONS[idx],
    'application-id': 'com.****.reader',
    channel: 'unknown',
    'net-env': '1',
    platform: 'android',
    'qm-params': '',
    reg: '0',
  };
  headers.sign = sign(headers);
  headers['User-Agent'] =
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
  return headers;
}

export function queryEncode(params) {
  return Object.keys(params)
    .sort()
    .map((key) => `${escapeRFC3986(key)}=${escapeRFC3986(params[key] ?? '')}`)
    .join('&');
}

function escapeRFC3986(s) {
  let out = '';
  for (const byte of Buffer.from(String(s), 'utf8')) {
    if (
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a) ||
      (byte >= 0x30 && byte <= 0x39) ||
      byte === 0x2d || byte === 0x5f || byte === 0x2e || byte === 0x7e
    ) {
      out += String.fromCharCode(byte);
    } else if (byte === 0x20) {
      out += '+';
    } else {
      out += '%' + byte.toString(16).toUpperCase().padStart(2, '0');
    }
  }
  return out;
}

export function safeFilename(name) {
  let s = String(name).replace(/[<>:"/\\|?*]/g, '');
  s = s.replace(/^[. ]+|[. ]+$/g, '');
  return s || 'book';
}
