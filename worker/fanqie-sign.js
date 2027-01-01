/**
 * Fanqie App request signing (x-gorgon / x-helios / x-medusa).
 * Ported from the public Apache-2.0 implementation in
 * Daniel4871695/fanqnovel-downloader fanqie_all.py, which matches the
 * anonymous device + registerkey + batch_full flow the Tomato kernel uses.
 * No user credentials are involved.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const MASK32 = 0xffffffff;
const APP_ID = '1967';
const CHANNEL_ID = '1588093228';
const GORGON_SDK_VERSION = 67503104;

const MEDUSA_SIGN_KEY = Buffer.from('8ebdfa3806ecc5cee79423e6029ed82540bc2218bb7eaef71cb691f7aa8aa2f5', 'hex');
const MEDUSA_AES_KEY = Buffer.from('f1593376766ea98d34f31b057a9d5be4', 'hex');
const MEDUSA_AES_IV = Buffer.from('1fe109a4125283f418de9e051a969e12', 'hex');
const MEDUSA_SBOX = Buffer.from(
  '+n0Ia5xZs0sEXznQOEqRmQBnpiCf9U2Ccybu3xhmgzOAAxn72f6uqqmwUsYL83klTni0NqxdGieeiNu9PGPsSRXBMB/cuFbUbM3KCUPINaPvHvSW0vwOcnuUhNHqRVpiAj/TEoE0K91+5ijypUYTATsh9mE3KSoN7Yyvv51cuyR2D3XkU4nhmI2xmmVwT1RMWKtub4sjxAcRDLrPoKSO2AU9FLLadMPX577Wf95IFj6FkKFVt3dCIsmGUC4X+WQxLJvxbRxEaOPpqJOXyzJX6+Vxaq3AzMfF/WAdoi1Hp+JRaV56zgpBtpWP97mH4DoGEIq1+FvV8LyS/3wvwugbQOwb2r26mJEMsiuDQTRn+wrYdrVGBVlhI3WQhyrjUBVMrLF5667llUcEaPCGPVGLD8qO5LlO8hKCvA7V9+8oJc9bXelqVQLhM76T5/WtnT45JKji+hdX0HoNCDDWuKON/QeaxB5uImSX0h2wv0VmP2zd2yeApxHcpsVS+MC2yFwAc2B7oBkTqsk1SEvTpM2fmfMQREBUfin0Bh+iq6EvPPavhWI2IX9e3yAas7Tm/3KEj2UmlFp36kN4x0rMLBRrxuh0U/zUHM4xcAMYjJY4MonxOl/X+alpt2M3WMI7w3HLnpIBigtNiJu7T21v4P6lSd5WFgntnMEt7oF92XzRLkJbTcGmXepE/UVOG6E/0YnhfS+q26utWcuxzpooyeD2cDlK1/8w9d28VzsRjbLuALbmGlp8+d7EzS6Au7lMpZ+ECMZvQmzwJ+eLOpxR+2chdUExp8ogQyq3v9l68rX4jCwjg0+PYKAEEzcU4wHFY2ZcdIHfWL1okD3SszT0GZMyKdZJrg1L2AeerB4tC0C4crp2EHGo5FYdSP7lwkeR2ocmnR+Ia8CYviUJlzOjhRZef9xuVOn3qcjow3fQgivsAmKKkg4+sA8F8/GWeDiGNhg8JM8KtFPMYWWkx5TVFX5t73kiNRJqjlIGVXtGZFCV4gzt0xcDopuZ6xz8r9Rzafpf9ywev8jh8592gHFIqpStZPuJxmDDMrNN0uBE3V+oscdoIzTJbRJ/t+sVvqnReJOgDJKk10fjisJwqyZBmnmn2BSFj8BvVtCMEbkuPOKdzw7eA11GPs04Qw8zWtkaZWwiO/wwpojqN6K0jY5RnNZA7vn4hPSul+nKCkVnVwQvg1zVxcSCtqORmB9KrJaBbssbCQivGJVJfVTt+hYxOtq4ZvWl8f4QAQZ0zGPffCgl9s6yT4vlvIdpu4YhBwA25wtQWZsc6GJYGWHyvSdeuh3mmUI9DSq13Fsp8C1MU3tqc04/df9LoTUXVXI5INOw/e8C7Hd+5CvbkMEFnnrUUmskEw==',
  'base64'
);

const BRANCH2_ORDERS = Buffer.from(
  '0f0704000908030a060b050d0e010c020f05080c0009020103070e060b0a0d04060500070c000a04080f010b0d09020e060b02050403080101070a000d0c090e0d070e0f0b0208030c0509010004060a0d0902060f0b0a040807000c0503010e0c090f07060f030e020d0405010b0a000c050a090e0802040407030f01060b000b0f0408020a0700090d06010e03050c0b060a0508020c03070f0e090d0001040906080f050800040a0b030d01020c0e090d0c0604070a03030f00080105020e01000d0f090a0b0e0402080703060c0501080a0c0f0905060b000304020e070d04080f000c0f0e0d0a01060207090503040205080d0b0a0606000e0f070c09030a08040f000b01060d0c0709030e05020a070b050f00020e0108030d0c0609040d070f08050f06040b0a0e0c090002030d0c020704010b0e0e08060f09050003',
  'hex'
);
const BRANCH2_SV = [
  0xa7aefe20, 0x7149f1d6, 0x47e4ca07, 0xe9b58f67, 0x93b924de, 0xc614d0f5, 0x38afe0ef, 0xb2bbad73,
  0xe24444c3, 0x9d3aec9b, 0xdf7b37e4, 0xd8b16d40, 0xf8ac31b8, 0x76b9a90b, 0x31d833ee, 0x953fce64,
  0x353595a4, 0x4609c13b, 0x36925008, 0x8c6d0925, 0x5df5c177, 0x1cfbf52b, 0x8a4fa7f0, 0x114ca35e,
  0x8193f984, 0x7a7a8733, 0x316ab4d5, 0x3c20cfc9, 0xa6d84453, 0x3a18500c, 0x798ec47a, 0x97a76b28,
  0x66c4ff96, 0x51716443, 0x0dd2fc3b, 0xb5696da7, 0xbbeb3ac5, 0x5c53d204, 0xd32608ce, 0x7279b9ec,
  0xf4188ecf, 0xf7d793db, 0x332cc491, 0xab76ae15, 0x9bebe727, 0x18a01384, 0x5be9f8a7, 0x5f90a754,
  0x39b663c0, 0x36673c83, 0x7c92f514, 0x9d7d94d7, 0xe2e8d9aa, 0x5f7e9ea9, 0x7abd4551, 0x569e05da,
  0x40a25632, 0x3df5a9a5, 0xbab37d80, 0x454286dc, 0x3f5d4e78, 0x03d7b75d, 0xb1fe4af7, 0xa5ab26a3,
];
const BRANCH0_IV = [0xc4a78580, 0xb3c0fd39, 0xc58c5686, 0xc9aa3ba7, 0xf5a7adf2, 0x963c2ed1];
const BRANCH0_TT = [
  0xebb64faf, 0x07aadcc2, 0xcf3187bf, 0xe01138ff, 0x6d0bfcff, 0x5a30a3be, 0xb41ad638, 0x34180eb8,
  0xf233eb6f, 0xb1a584cc, 0xccc30dc7, 0x47d1db51, 0xd55653de, 0x70a84fa1, 0x57473c12, 0xf76f0288,
  0x2c077f0a, 0xda0dcad0, 0xfbb86f6c, 0xfdc4cf00, 0x688a020d, 0xe676c6a6, 0x8cd6338b, 0x1a3c8d0e,
  0xcce8b06b, 0x6ad0ed0b, 0xa0522717, 0xdc71ac83, 0x2285db71, 0xd5b4dda6, 0x736f8650, 0x6560306c,
  0x617ce2a6, 0xe423417e, 0x0a40e143, 0x544e4032, 0x88dffb2a, 0x716c1ae0, 0x4c467a88, 0x05b23bb3,
  0xe1d0b866, 0xbaa3dcb8, 0xae3374d3, 0xc3381a50, 0x1702f75b, 0xfe6da368, 0xf0b4cf48, 0x4e0ffbb8,
  0x72aad10d, 0x26c53a3d, 0xf2bce0f6, 0xb4557581, 0x4a257fdd, 0x8c3182a2, 0xab0b3b86, 0x3d5dfb14,
  0x4f103634, 0xd37b52d7, 0x444eff16, 0xeb0a33d1, 0x6ca86f6e, 0x00284ba7, 0x08387cfa, 0x5fb37586,
];
const BRANCH0_INIT = [0x7aba4fc8, 0x67166507, 0x6403fa00, 0x340f512f, 984304912, 3005047866, 2874125293, 2152413264];
const BRANCH0_ROUNDS = [
  [101, 5, 7, 6, 3, 2, 1, 0, 5, 4, 3],
  [96, 0, 6, 7, 5, 3, 2, 1, 5, 4, 4],
  [96, 7, 6, 2, 1, 4, 0, 5, 4, 3, 5],
  [99, 3, 6, 2, 4, 5, 1, 0, 0, 7, 6],
  [96, 0, 5, 6, 7, 3, 1, 2, 5, 4, 4],
  [100, 2, 0, 3, 5, 4, 6, 7, 2, 1, 5],
];

const AES_CON2 = [
  [1, 0, 2, 3],
  [2, 0, 3, 1],
  [0, 1, 3, 2],
  [1, 0, 2, 3],
];
const AES_ORDER = [
  [0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3],
  [0, 9, 14, 15, 4, 13, 2, 7, 8, 1, 6, 3, 12, 5, 10, 11],
  [0, 9, 14, 7, 4, 13, 2, 11, 8, 1, 6, 3, 12, 5, 10, 15],
  [0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3],
];
const AES_INIT_WORD = [0xca025ddc, 0x823dc546, 0xc9420583, 0xc298225f];

const TT_CONST = Buffer.from(
  '4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58',
  'hex'
);
const TT_PREFIX = Buffer.from(
  '3176c9b6d71579d7e82179c9e7cbde787b54d541bad3b15f2e8fed92293fa25a',
  'hex'
);
const TT_MAGIC = Buffer.from([0x74, 0x63, 0x05, 0x10, 0x00, 0x00]);

function u32(v) {
  return v >>> 0;
}
function rol32(v, n) {
  n &= 31;
  v >>>= 0;
  if (!n) return v;
  return ((v << n) | (v >>> (32 - n))) >>> 0;
}
function ror32(v, n) {
  n &= 31;
  v >>>= 0;
  if (!n) return v;
  return ((v >>> n) | (v << (32 - n))) >>> 0;
}
function ror64(v, n) {
  v = BigInt.asUintN(64, v);
  n = BigInt(n & 63);
  if (n === 0n) return v;
  return BigInt.asUintN(64, (v >> n) | (v << (64n - n)));
}
function add64(a, b) {
  return BigInt.asUintN(64, a + b);
}
function bitReverse(v) {
  let r = 0;
  for (let i = 0; i < 8; i++) r = ((r << 1) | ((v >> i) & 1)) & 0xff;
  return r;
}
function le32(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0);
  return b;
}
function be32(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(v >>> 0);
  return b;
}
function md5Raw(data) {
  return createHash('md5').update(data).digest();
}
function sha512(data) {
  return createHash('sha512').update(data).digest();
}

function getIv(iv, data) {
  let value = iv >>> 0;
  for (let i = 0; i < data.length; i++) {
    const b = data[i];
    if ((i & 1) === 0) {
      value = ((value >>> 4) ^ value ^ ((value << 6) >>> 0) ^ b) >>> 0;
    } else {
      const inner = ((value >>> 7) ^ value ^ (b | ((value << 12) >>> 0))) >>> 0;
      value = (~inner) >>> 0;
    }
  }
  return value;
}

function sumMd5(data) {
  let check = 0x20220420;
  for (let i = 0; i < 12; i++) {
    let temp;
    if ((i & 1) === 0) {
      temp = ((check >>> 3) ^ check) >>> 0;
      check = (data[i] ^ ((check << 7) >>> 0)) >>> 0;
    } else {
      temp = ((check >>> 5) ^ check) >>> 0;
      check = (~(data[i] | ((check << 11) >>> 0))) >>> 0;
    }
    check = (check ^ temp) >>> 0;
  }
  return ((check | 4) ^ 0x01000000) >>> 0;
}

function sm3(msg) {
  const h = [0x7380166f, 0x4914b2b9, 0x172442d7, 0xda8a0600, 0xa96f30bc, 0x163138aa, 0xe38dee4d, 0xb0fb0e4e];
  const data = Buffer.concat([Buffer.from(msg), Buffer.from([0x80])]);
  const bitLen = msg.length * 8;
  let padded = data;
  while ((padded.length + 8) % 64 !== 0) padded = Buffer.concat([padded, Buffer.from([0])]);
  const lenBuf = Buffer.alloc(8);
  lenBuf.writeBigUInt64BE(BigInt(bitLen));
  padded = Buffer.concat([padded, lenBuf]);

  const w = new Array(68);
  const wp = new Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = padded.readUInt32BE(off + i * 4);
    for (let j = 16; j < 68; j++) {
      const x = (w[j - 16] ^ w[j - 9] ^ rol32(w[j - 3], 15)) >>> 0;
      w[j] = (sm3p1(x) ^ rol32(w[j - 13], 7) ^ w[j - 6]) >>> 0;
    }
    for (let j = 0; j < 64; j++) wp[j] = (w[j] ^ w[j + 4]) >>> 0;
    let [a, b, c, d, e, f, g, hh] = h;
    for (let j = 0; j < 64; j++) {
      const tj = j < 16 ? 0x79cc4519 : 0x7a879d8a;
      const ss1 = rol32((rol32(a, 12) + e + rol32(tj, j)) >>> 0, 7);
      const ss2 = (ss1 ^ rol32(a, 12)) >>> 0;
      const tt1 = (sm3ff(j, a, b, c) + d + ss2 + wp[j]) >>> 0;
      const tt2 = (sm3gg(j, e, f, g) + hh + ss1 + w[j]) >>> 0;
      d = c;
      c = rol32(b, 9);
      b = a;
      a = tt1;
      hh = g;
      g = rol32(f, 19);
      f = e;
      e = sm3p0(tt2);
    }
    const next = [a, b, c, d, e, f, g, hh];
    for (let i = 0; i < 8; i++) h[i] = (h[i] ^ next[i]) >>> 0;
  }
  const out = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) out.writeUInt32BE(h[i] >>> 0, i * 4);
  return out;
}
function sm3ff(j, x, y, z) {
  if (j < 16) return (x ^ y ^ z) >>> 0;
  return ((x & y) | (x & z) | (y & z)) >>> 0;
}
function sm3gg(j, x, y, z) {
  if (j < 16) return (x ^ y ^ z) >>> 0;
  return ((x & y) | ((~x >>> 0) & z)) >>> 0;
}
function sm3p0(x) {
  return (x ^ rol32(x, 9) ^ rol32(x, 17)) >>> 0;
}
function sm3p1(x) {
  return (x ^ rol32(x, 15) ^ rol32(x, 23)) >>> 0;
}

const UNRESERVED = new Set(['-', '_', '.', '!', '~', '*', "'", '(', ')']);
export function encodeComponent(value) {
  const raw = Buffer.from(String(value), 'utf8');
  let out = '';
  for (const c of raw) {
    if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || (c >= 0x30 && c <= 0x39) || UNRESERVED.has(String.fromCharCode(c))) {
      out += String.fromCharCode(c);
    } else {
      out += '%' + c.toString(16).toUpperCase().padStart(2, '0');
    }
  }
  return out;
}
export function encodeQuery(pairs) {
  return pairs.map(([k, v]) => encodeComponent(k) + '=' + encodeComponent(v)).join('&');
}

function drawEntropy(nowMillis) {
  const buf = randomBytes(16);
  const n = buf.readBigUInt64LE(0);
  return {
    EnvLaunch: 100 + Number(n % 21n),
    EnvPID: 10001 + (buf.readUInt16LE(8) % 2000),
    NowSecs: Math.floor(nowMillis / 1000),
    MessageRandom: buf.readUInt32LE(0),
    Random: buf.readUInt32LE(4),
    PackedRandom: buf.readUInt32LE(8),
    GorgonRandom: buf.readUInt16LE(12),
    HeliosRandom: buf.readUInt32LE(12),
  };
}

function rc4Gorgon(data, key) {
  const s = Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 255;
    s[i] = s[j];
  }
  const out = Buffer.alloc(data.length);
  let i = 0;
  j = 0;
  for (let n = 0; n < data.length; n++) {
    i += 1;
    const x = s[i & 255];
    j = (j + x) & 255;
    const y = s[j & 255];
    s[i & 255] = y;
    out[n] = data[n] ^ s[(y + y) & 255];
  }
  return out;
}

function xGorgon(query, body, khronos, rand) {
  const queryMd5 = md5Raw(Buffer.from(query, 'utf8'));
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  const payload = Buffer.concat([queryMd5.subarray(0, 4), bodyMd5.subarray(0, 4), Buffer.alloc(4), le32(GORGON_SDK_VERSION), be32(khronos)]);
  const r = rand >>> 0;
  const key = Buffer.from([0x4a, 0x40, 0x16, (r >>> 8) & 255, 0x47, 0x6c, 0x01, r & 255]);
  const out = rc4Gorgon(payload, key);
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const value = out[i];
    const swapped = ((value >>> 4) | (value << 4)) & 0xff;
    const nxt = i + 1 < n ? out[i + 1] : out[0];
    out[i] = (~(bitReverse(nxt ^ swapped) ^ 20)) & 0xff;
  }
  return Buffer.concat([Buffer.from([0x84, 0x04, r & 255, (r >>> 8) & 255, 0x40, 0x01]), out]).toString('hex');
}

function diffuse(words) {
  const table = [words[0]];
  let b0 = words[0];
  let b8 = words[1];
  const queue = words.slice(2);
  for (let i = 0; i < 34; i++) {
    let x8 = add64(ror64(b8, 8), b0) ^ BigInt(i);
    queue.push(x8);
    x8 = x8 ^ ror64(b0, 61);
    table.push(x8);
    b0 = x8;
    b8 = queue.shift();
  }
  return table;
}

function heliosPad(khronos) {
  const text = Buffer.from(`${khronos >>> 0}-${CHANNEL_ID}-${APP_ID}`, 'utf8');
  const fill = 16 - (text.length % 16);
  const size = Math.floor((text.length + 1 + 15) / 16) * 16;
  const out = Buffer.alloc(size, fill);
  text.copy(out, 0);
  return out;
}

function assembleHelios(khronos, rand) {
  const r = rand >>> 0;
  const digest = md5Raw(Buffer.concat([le32(r), Buffer.from(APP_ID, 'utf8')]));
  const ascii = Buffer.from(digest.toString('hex'), 'latin1');
  const words = [];
  for (let i = 0; i < 4; i++) words.push(ascii.readBigUInt64LE(i * 8));
  const table = diffuse(words);
  const padded = heliosPad(khronos);
  const blocks = [];
  for (let off = 0; off < padded.length; off += 16) {
    let a = padded.readBigUInt64LE(off);
    let b = padded.readBigUInt64LE(off + 8);
    for (let t = 0; t < 34; t++) {
      b = table[t] ^ add64(a, ror64(b, 8));
      a = b ^ ror64(a, 61);
    }
    const blk = Buffer.alloc(16);
    blk.writeBigUInt64LE(a, 0);
    blk.writeBigUInt64LE(b, 8);
    blocks.push(blk);
  }
  return Buffer.concat([le32(r), ...blocks]).toString('base64');
}

function varint(value) {
  let v = BigInt.asUintN(64, BigInt(value));
  const out = [];
  while (v > 127n) {
    out.push(Number(v & 127n) | 128);
    v >>= 7n;
  }
  out.push(Number(v));
  return Buffer.from(out);
}
function protoKey(tag, wire) {
  return varint((tag << 3) | wire);
}
function protoBytes(tag, body) {
  if (!body || body.length === 0) return Buffer.alloc(0);
  const b = Buffer.from(body);
  return Buffer.concat([protoKey(tag, 2), varint(b.length), b]);
}
function protoString(tag, s) {
  return protoBytes(tag, Buffer.from(String(s), 'utf8'));
}
function zigzag(value) {
  const v = BigInt(value);
  const left = BigInt.asUintN(64, v << 1n);
  const sign = v < 0n ? 0xffffffffffffffffn : 0n;
  return left ^ sign;
}
function protoSint(tag, value) {
  return Buffer.concat([protoKey(tag, 0), varint(zigzag(value))]);
}
function protoFloat(tag, value) {
  const b = Buffer.alloc(4);
  b.writeFloatLE(value);
  return Buffer.concat([protoKey(tag, 5), b]);
}

function xorBytes(a, b) {
  const out = Buffer.alloc(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i % b.length];
  return out;
}

function expandAes(key, word) {
  const init = AES_INIT_WORD[word];
  const box = MEDUSA_SBOX.subarray(word * 256, (word + 1) * 256);
  const initial = Buffer.concat([le32(init), le32(init), le32(init), le32(init)]);
  const expanded = Buffer.alloc(48);
  for (let i = 0; i < 16; i++) expanded[i] = initial[i] ^ key[i];
  let rounds = 8;
  for (let i = 4; i < 12; i++) {
    const at = 4 * (i - 1);
    let a = expanded[at];
    let b = expanded[at + 1];
    let c = expanded[at + 2];
    let d = expanded[at + 3];
    if ((i & 3) === 0) {
      const t = ((init >>> (rounds & 24)) ^ box[b]) & 255;
      b = box[c];
      c = box[d];
      d = box[a];
      a = t;
    }
    rounds = (rounds + 2) >>> 0;
    expanded[at + 4] = a ^ expanded[at - 12];
    expanded[at + 5] = b ^ expanded[at - 11];
    expanded[at + 6] = c ^ expanded[at - 10];
    expanded[at + 7] = d ^ expanded[at - 9];
  }
  const rows = [];
  for (let i = 0; i < 12; i++) rows.push([expanded[i * 4], expanded[i * 4 + 1], expanded[i * 4 + 2], expanded[i * 4 + 3]]);
  return rows;
}

function addCon(state, keys, con2) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) state[i][j] ^= keys[i][con2[j]];
}
function aesSub(box, state, con2) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) state[i][j] = box[state[i][j]];
  const old = state.map((row) => row.slice());
  for (let i = 0; i < 4; i++) state[i] = old[con2[i]].slice();
}
function aesShift(order, state) {
  const flat = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) flat.push(state[i][j]);
  for (let i = 0; i < 16; i++) state[Math.floor(i / 4)][i % 4] = flat[order[i]];
}
function aesShiftCon(state, con2) {
  const old = state.map((row) => row.slice());
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) state[i][j] = old[i][con2[j]];
}
function xt(x) {
  let v = (x << 1) & 0xff;
  if (x & 128) v ^= 0x1b;
  return v;
}
function mixColumns(state) {
  for (let i = 0; i < 4; i++) {
    const t = state[0][i] ^ state[1][i] ^ state[2][i] ^ state[3][i];
    const u = state[0][i];
    state[0][i] ^= t ^ xt(state[0][i] ^ state[1][i]);
    state[1][i] ^= t ^ xt(state[1][i] ^ state[2][i]);
    state[2][i] ^= t ^ xt(state[2][i] ^ state[3][i]);
    state[3][i] ^= t ^ xt(state[3][i] ^ u);
  }
}
function aesBlock(box, con2, order, keys, value) {
  const state = [];
  for (let i = 0; i < 4; i++) state.push([value[i * 4], value[i * 4 + 1], value[i * 4 + 2], value[i * 4 + 3]]);
  addCon(state, keys.slice(0, 4), con2);
  for (const i of [1, 2]) {
    aesSub(box, state, con2);
    aesShift(order, state);
    if (i === 1) {
      aesShiftCon(state, con2);
      mixColumns(state);
    }
    addCon(state, keys.slice(i * 4, i * 4 + 4), con2);
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) state[i][j] ^= keys[4 + i][j];
  const out = Buffer.alloc(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out[i * 4 + j] = state[i][j];
  return out;
}

function aesEncryptMedusa(data, iv, khronos) {
  const source = Buffer.from(data);
  const plaintext = Buffer.alloc(32);
  for (let i = 0; i < 31; i++) {
    const at = i * 8;
    let n0 = (source[at] >> 4) & 2;
    let n1 = n0 | (source[at + 1] & 64);
    let n2 = n1 | ((source[at + 2] >> 2) & 1);
    let n3 = n2 | (((source[at + 3] << 3) & 0xff) & 128);
    let n4 = n3 | ((source[at + 4] >> 1) & 4);
    let n5 = n4 | (((source[at + 5] << 3) & 0xff) & 16);
    let n6 = n5 | (((source[at + 6] << 5) & 0xff) & 32);
    plaintext[i] = (n6 | ((source[at + 7] >> 4) & 8)) & 0xff;
  }
  plaintext[31] = 1;
  const word = khronos & 3;
  const box = MEDUSA_SBOX.subarray(word * 256, (word + 1) * 256);
  const con2 = AES_CON2[word];
  const order = AES_ORDER[word];
  const keys = expandAes(MEDUSA_AES_KEY, word);
  let previous = Buffer.from(iv);
  const blocks = [];
  for (const off of [0, 16]) {
    const value = aesBlock(box, con2, order, keys, xorBytes(plaintext.subarray(off, off + 16), previous));
    blocks.push(value);
    previous = value;
  }
  const blockBytes = Buffer.concat(blocks);
  const out = Buffer.from(source);
  for (let i = 0; i < 31; i++) {
    const at = i * 8;
    const k = blockBytes[i];
    out[at] = (out[at] & 0xdf) | ((k << 4) & 32);
    out[at + 1] = (out[at + 1] & 0xbf) | (k & 64);
    out[at + 2] = (out[at + 2] & 0xfb) | ((k << 2) & 4);
    out[at + 3] = (out[at + 3] & 0xef) | ((k >> 3) & 16);
    out[at + 4] = (out[at + 4] & 0xf7) | (((k + k) & 0xff) & 8);
    out[at + 5] = (out[at + 5] & 0xfd) | ((k >> 3) & 2);
    out[at + 6] = (out[at + 6] & 0xfe) | ((k >> 5) & 1);
    out[at + 7] = (out[at + 7] & 0x7f) | ((k << 4) & 128);
  }
  return Buffer.concat([Buffer.from([blockBytes[31]]), out]);
}

function branchOf(querySm3, bodyMd5, ts) {
  let iv = getIv(0x20230928, querySm3);
  iv = getIv(iv, bodyMd5);
  iv = getIv(iv, ts);
  const low = iv & 15;
  return (low - ((((low * 171) >>> 9) * 3) >>> 0)) >>> 0;
}

function expandWords(data) {
  const di = [];
  for (let off = 0; off + 3 < data.length; off += 4) di.push(data.readUInt32BE(off));
  let di0 = di[0];
  for (let i = 0; i < 112; i++) {
    const di1 = di[i + 1];
    const di14 = di[i + 14];
    const r1 = (rol32(di1, 14) ^ rol32(di1, 25) ^ (di1 >>> 3)) >>> 0;
    const r2 = (rol32(di14, 13) ^ rol32(di14, 15) ^ (di14 >>> 10)) >>> 0;
    di.push((di0 + di[i + 9] + r1 + r2) >>> 0);
    di0 = di1;
  }
  return di;
}

function mixRounds(state, rounds, di, tt, ivV1) {
  state = state.slice();
  for (let i = 0; i < rounds[0]; i++) {
    const base = (ivV1 + i) >>> 0;
    const w = di[base & 127];
    const n1 = ((((state[rounds[3]] ^ state[rounds[4]]) & state[rounds[1]]) ^ state[rounds[3]]) >>> 0);
    const n2 = (rol32(state[rounds[1]], 26) ^ rol32(state[rounds[1]], 21) ^ rol32(state[rounds[1]], 7)) >>> 0;
    const n4 = (w + n1 + n2 + tt[base & 63] + state[rounds[5]]) >>> 0;
    const n5 = (rol32(state[rounds[2]], 30) ^ rol32(state[rounds[2]], 19) ^ rol32(state[rounds[2]], 10)) >>> 0;
    const n6 = ((state[rounds[2]] & state[rounds[6]]) | ((state[rounds[2]] | state[rounds[6]]) & state[rounds[7]])) >>> 0;
    const n7 = (n5 + n6) >>> 0;
    const old = state[rounds[9]];
    const last = state[state.length - 1];
    state = [last, ...state.slice(0, -1)];
    state[rounds[10]] = (n7 + n4) >>> 0;
    state[rounds[8]] = (old + n4) >>> 0;
  }
  return state;
}

function branch0F13(querySm3, bodyMd5, ts, khronos, ivV0) {
  const ivV1 = BRANCH0_IV[Math.min(ivV0, BRANCH0_IV.length - 1)];
  const countV1 = (ivV1 + khronos + 1) & 255;
  const countV2 = (ivV1 + khronos) >>> 0;
  const tt = BRANCH0_TT.map((v) => ror32(v, countV1));
  const n0 = (countV2 + 2) & 7;
  const seed = [0xfa, 0x45, 0x61, 0xd7];
  const pad = Buffer.from(seed.map((s) => ((s | (s << 8)) >>> n0) & 255));
  const data = Buffer.concat([querySm3, bodyMd5, ts, pad, Buffer.from('00000000000001a0', 'hex')]);
  const di = expandWords(data);
  const init = BRANCH0_INIT.map((v) => ror32(v, countV2 & 31));
  const d = mixRounds(init.slice(), BRANCH0_ROUNDS[ivV0], di, tt, ivV1);
  const ret = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) ret.writeUInt32BE((d[i] + init[i]) >>> 0, i * 4);
  for (let i = 0; i < 16; i++) ret[i] ^= ret[16 + i];
  return Buffer.concat([ret.subarray(0, 16), le32(sumMd5(ret.subarray(0, 16)))]);
}

function md5V3Step(kind, a, b, c, d, m, shift, constant) {
  let f;
  if (kind === 0) f = ((b & c) | ((~b >>> 0) & d)) >>> 0;
  else if (kind === 1) f = ((b & d) | (c & (~d >>> 0))) >>> 0;
  else if (kind === 2) f = (b ^ c ^ d) >>> 0;
  else f = (c ^ (b | (~d >>> 0))) >>> 0;
  return (b + rol32((a + f + m + constant) >>> 0, shift)) >>> 0;
}

function md5SumV3(message, countV2, orders, countV1) {
  const sv = BRANCH2_SV.map((v) => ror32(v, countV1));
  const start = [ror32(0x79e0f2fb, countV2), ror32(0xc8b52570, countV2), ror32(0xebc2f8cd, countV2), ror32(0x7c104d93, countV2)];
  const endCount = (countV2 + 6) & 255;
  const end = [ror32(0x19be4866, endCount), ror32(0xe85986b4, endCount), ror32(0xe19b326e, endCount), ror32(0x71d1d7d4, endCount)];
  const m = [];
  for (let i = 0; i < 16; i++) m.push(message.readUInt32LE(i * 4));
  let [a, b, c, d] = start;
  const run = (kind, shifts, offset) => {
    for (let i = 0; i < 16; i++) {
      const phase = i & 3;
      const w = m[orders[offset + i]];
      const k = sv[offset + i];
      if (phase === 0) a = md5V3Step(kind, a, b, c, d, w, shifts[i], k);
      else if (phase === 1) d = md5V3Step(kind, d, a, b, c, w, shifts[i], k);
      else if (phase === 2) c = md5V3Step(kind, c, d, a, b, w, shifts[i], k);
      else b = md5V3Step(kind, b, c, d, a, w, shifts[i], k);
    }
  };
  run(0, [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22], 0);
  run(1, [5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20], 16);
  run(2, [4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23], 32);
  run(3, [6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21], 48);
  const words = Buffer.concat([
    le32(((start[0] + a) >>> 0) ^ end[0]),
    le32(((start[1] + b) >>> 0) ^ end[1]),
    le32(((start[2] + c) >>> 0) ^ end[2]),
    le32(((start[3] + d) >>> 0) ^ end[3]),
  ]);
  return Buffer.concat([words, le32(sumMd5(words))]);
}

function branch2F13(iv, querySm3, bodyMd5, ts, khronos) {
  const v = (iv & 13) * 86;
  const ivV0 = ((((v >>> 15) & 255) + ((v >>> 8) & 255)) >>> 0);
  const n1s = [0x8980f29b, 0xeb549c7f, 0xb08726db, 0xd40cb5e6, 0xe8f559e4];
  const n1 = n1s[Math.min(ivV0, n1s.length - 1)];
  const countV1 = (n1 + khronos + 1) & 255;
  const countV2 = (n1 + khronos) >>> 0;
  const shift = (countV2 + 5) & 7;
  const seed = [0x84, 0x96, 0x77, 0x9d, 0xd4, 0x15, 0x0b, 0xf8];
  const pad = Buffer.from(seed.map((s) => ((s | (s << 8)) >>> shift) & 255));
  const data = Buffer.concat([querySm3, bodyMd5, ts, pad, Buffer.from('a0010000', 'hex')]);
  const begin = ivV0 << 6;
  return md5SumV3(data, countV2, BRANCH2_ORDERS.subarray(begin, begin + 64), countV1);
}

function hashF13(querySm3, bodyMd5, ts, khronos) {
  let iv = getIv(0x20230928, querySm3);
  iv = getIv(iv, bodyMd5);
  iv = getIv(iv, ts);
  const low = iv & 15;
  const ivV0 = (low * 171) >>> 9;
  const branch = (low - ivV0 * 3) >>> 0;
  if (branch === 2) return branch2F13(iv, querySm3, bodyMd5, ts, khronos >>> 0);
  if (branch !== 0) {
    const summed = Buffer.concat([querySm3, bodyMd5]);
    return Buffer.concat([querySm3.subarray(0, 16), bodyMd5, le32(sumMd5(summed))]);
  }
  return branch0F13(querySm3, bodyMd5, ts, khronos >>> 0, ivV0);
}

function xmxor(data, key) {
  const n = data.length;
  const encoded = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    const at = (i * 4) & 28;
    const d0 = key[at];
    const d1 = key[at + 1];
    let d2 = (((((data[i] << 4) | (data[i] >> 4)) & 0xff) + d0) & 0xff);
    d2 = ((~d2) & 0xff) ^ d1;
    d2 = ((d2 << 3) | (d2 >> 5)) & 0xff;
    d2 = (d2 + d1) & 0xff;
    d2 ^= d0;
    encoded[n - i - 1] = (~d2) & 0xff;
  }
  const last = encoded[n - 1] ^ encoded[n - 2];
  const first = encoded[0];
  encoded[0] = (((~last) & 0xff) + first) & 0xff;
  encoded[1] = ((encoded[0] ^ encoded[n - 1] ^ 254) + encoded[1]) & 0xff;
  const shifted = ((encoded[1] << 3) | (encoded[1] >> 5)) & 0xff;
  const fix2 = ((last - first) ^ (shifted ^ 2)) & 0xff;
  encoded[2] = (encoded[2] + fix2) & 0xff;
  for (let i = 0; i < n - 4; i++) {
    const sh = ((encoded[i + 2] << 3) | (encoded[i + 2] >> 5)) & 0xff;
    const temp = sh ^ encoded[i + 1] ^ ((i + 3) & 0xff);
    encoded[i + 3] = (((~temp) & 0xff) + encoded[i + 3]) & 0xff;
  }
  encoded[n - 1] ^= encoded[n - 2];
  let s = 0;
  for (let i = 1; i < n; i++) s = (s + encoded[i]) >>> 0;
  encoded[0] = ((encoded[0] ^ encoded[1]) + (s & 0xff)) & 0xff;
  return encoded;
}

function keyHash(signKey, rand) {
  const r = rand >>> 0;
  const h = sm3(Buffer.concat([signKey, le32(r), signKey]));
  const d1 = (r >>> 16) & 255;
  let d2 = (((d1 << 11) | (r >>> 24)) >>> 0);
  d2 = (d2 ^ (d1 >>> 5)) >>> 0;
  d2 = (d2 ^ d1) >>> 0;
  d2 = (~d2) >>> 0;
  return [h, le32(d2)];
}

function deviceProto(deviceId) {
  return Buffer.concat([
    protoSint(1, 1), protoSint(2, 2), protoString(3, APP_ID), protoString(4, deviceId),
    protoString(5, 'Ai6svO3PyrwDOUSmO6ZcResxu'), protoString(6, '!noperm!'),
    protoSint(7, -888888), protoSint(8, -888888), protoSint(9, 3), protoSint(10, -888888),
    protoString(11, '!notset!'), protoString(12, 'Asia/Shanghai,8'), protoString(13, 'zh_CN'),
    protoSint(14, 4),
    protoFloat(16, 255.24993896484375), protoFloat(17, 35.58599090576172),
    protoFloat(18, 3.467449188232422), protoFloat(19, 3.467449188232422),
    protoFloat(20, 255.1754913330078), protoFloat(21, 42.17544174194336),
    protoString(22, '16'), protoSint(23, 41), protoSint(24, 36),
    protoSint(25, 1728388016635), protoSint(26, 1728388016635),
    protoSint(27, 1728388016635), protoSint(28, 1728388016637), protoSint(29, -1),
    protoString(30, '25053RT47C'), protoString(31, 'Redmi'), protoString(32, '25053RT47C'),
    protoString(33, '25053RT47C'), protoString(34, 'Xiaomi'), protoString(35, 'Redmi'),
    protoString(36, 'Redmi'), protoSint(38, 31),
  ]);
}

function assembleMedusa(rawUrl, body, khronos, deviceId, versionName, entropy) {
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  const q = rawUrl.indexOf('?');
  const queryRaw = q >= 0 ? rawUrl.slice(q + 1) : '';
  const querySm3 = sm3(Buffer.from(queryRaw, 'utf8'));
  const ts = le32(khronos);
  const queryBodyTs = hashF13(querySm3, bodyMd5, ts, khronos);
  const check = ((((querySm3[0] & 63) << 14) | 0x18000001 | ((queryBodyTs[0] & 63) << 8)) >>> 0);
  const nested = Buffer.concat([protoSint(1, 111), protoSint(2, 10), protoSint(3, 694367), protoSint(5, 586952199)]);
  const nested13 = Buffer.concat([protoSint(1, entropy.NowSecs), protoSint(2, -2), protoSint(4, 200)]);
  const env = Buffer.concat([
    protoSint(1, entropy.EnvLaunch), protoSint(2, 146331399), protoSint(3, 146331396), protoSint(5, 7),
    protoString(6, 'v04.06.04.03-bugfix'), protoSint(7, entropy.EnvPID),
    protoBytes(12, deviceProto(deviceId)), protoBytes(13, nested13), protoString(14, versionName),
  ]);
  const queryHash = sm3(Buffer.concat([Buffer.from(queryRaw, 'utf8'), bodyMd5, Buffer.from('none')]));
  const fixed1 = Buffer.from('f7e85ffad7d7dc3bd62ac87057cf6118', 'hex');
  const fixed2 = Buffer.from('4001000000000000', 'hex');
  const message = Buffer.concat([
    protoBytes(1, fixed1), protoSint(2, 3), protoSint(3, entropy.MessageRandom >>> 0),
    protoString(4, APP_ID), protoString(5, deviceId), protoString(6, CHANNEL_ID),
    protoString(7, versionName), protoString(8, 'v04.06.04-ml-android'), protoSint(9, 67503104),
    protoBytes(10, fixed2), protoSint(12, khronos >>> 0), protoBytes(13, queryBodyTs),
    protoBytes(14, querySm3.subarray(0, 6)), protoBytes(15, nested),
    protoString(16, 'AXYQOS6n2m60x1fVZHIrH3iol'), protoSint(17, khronos >>> 0), protoBytes(19, queryHash),
    protoString(20, 'none'), protoSint(21, 312), protoBytes(23, env),
    protoString(24, '{"cmr":16777216,"cmr2":16777216,"un_h":1879194040,"vpn":0,"kd":0,"fkd":3672518972,"pd":-1872573247,"dyn":"","do":0,"tk":true}'),
  ]);
  const [h, seed] = keyHash(MEDUSA_SIGN_KEY, entropy.Random >>> 0);
  const transformed = Buffer.concat([fixed2, xmxor(message, h)]);
  transformed.reverse();
  for (let i = 0; i < transformed.length; i++) transformed[i] ^= seed[3 - (i & 3)];
  const packed = Buffer.concat([
    Buffer.from([0x35]),
    le32(entropy.PackedRandom >>> 0),
    le32(check),
    transformed,
    Buffer.from([(entropy.Random >>> 16) & 255, (entropy.Random >>> 24) & 255]),
  ]);
  const encrypted = aesEncryptMedusa(packed, MEDUSA_AES_IV, khronos >>> 0);
  const version = Buffer.from('03000000f7e85ffad7d7dc3bd62ac87057cf6118', 'hex');
  const prefix = Buffer.alloc(20);
  for (let i = 0; i < 5; i++) prefix.writeUInt32LE((version.readUInt32LE(i * 4) ^ (khronos >>> 0)) >>> 0, i * 4);
  const out = Buffer.concat([
    prefix,
    Buffer.from([entropy.Random & 255, (entropy.Random >>> 8) & 255, 0, 1]),
    encrypted,
  ]);
  return out.toString('base64');
}

export function signRequest(path, pairs, deviceId, versionName, body = null, nowMillis = Date.now()) {
  const entropy = drawEntropy(nowMillis);
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  let query = '';
  let ticket = 0;
  let khronos = 0;
  for (let offset = 0; offset < 32; offset++) {
    ticket = nowMillis + offset;
    khronos = Math.floor(ticket / 1000) >>> 0;
    const withTicket = pairs.concat([['ts', String(khronos)], ['_rticket', String(ticket)]]);
    query = encodeQuery(withTicket);
    const digest = sm3(Buffer.from(query, 'utf8'));
    if (branchOf(digest, bodyMd5, le32(khronos)) !== 1) break;
  }
  if (!entropy.NowSecs) entropy.NowSecs = khronos;
  const rawUrl = 'https://reading.snssdk.com' + path + '?' + query;
  const headers = {
    Accept: 'application/json; charset=utf-8,application/x-protobuf',
    'x-xs-from-web': '0',
    'x-ss-req-ticket': String(ticket),
    'x-tt-request-tag': 't=0;n=0',
    'sdk-version': '2',
    'passport-sdk-version': '50561',
    'x-vc-bdturing-sdk-version': '3.7.2.cn',
    'x-khronos': String(khronos),
    'x-ladon': be32(khronos).toString('base64'),
    'x-argus': le32(khronos).toString('base64'),
    'x-gorgon': xGorgon(query, body, khronos, entropy.GorgonRandom),
    'x-helios': assembleHelios(khronos, entropy.HeliosRandom),
    'x-medusa': assembleMedusa(rawUrl, body, khronos, deviceId, versionName, entropy),
  };
  if (body) {
    headers['Content-Type'] = 'application/json; charset=UTF-8';
    headers['x-ss-stub'] = md5Raw(body).toString('hex').toUpperCase();
  }
  return { query, headers };
}

function pkcs7Pad(data) {
  const pad = 16 - (data.length % 16);
  return Buffer.concat([data, Buffer.alloc(pad, pad)]);
}
function aesCbcEncrypt(plain, key, iv) {
  const c = createCipheriv('aes-128-cbc', key, iv);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(pkcs7Pad(plain)), c.final()]);
}

export function aesCbcDecrypt(ct, key, iv) {
  const d = createDecipheriv('aes-128-cbc', key, iv);
  d.setAutoPadding(false);
  const plain = Buffer.concat([d.update(ct), d.final()]);
  const pad = plain[plain.length - 1];
  if (pad < 1 || pad > 16 || pad > plain.length) throw new Error('bad padding');
  return plain.subarray(0, plain.length - pad);
}

export function ttEncrypt(data) {
  const prefixHash = sha512(TT_PREFIX);
  const keyIv = sha512(Buffer.concat([prefixHash, TT_CONST]));
  const key = keyIv.subarray(0, 16);
  const iv = keyIv.subarray(16, 32);
  const plain = Buffer.concat([sha512(data), data]);
  return Buffer.concat([TT_MAGIC, TT_PREFIX, aesCbcEncrypt(plain, key, iv)]);
}

export function gzipBody(data) {
  return gzipSync(data, { level: 6 });
}

export { md5Raw, APP_ID };
