// worker/index.js
import { timingSafeEqual, createHash as createHash4 } from "node:crypto";

// worker/qimao-sign.js
import { createHash } from "node:crypto";
var SIGN_KEY = "d3dGiJc651gSQ8w1";
var VERSIONS = [
  "73720",
  "73700",
  "73620",
  "73600",
  "73500",
  "73420",
  "73400",
  "73328",
  "73325",
  "73320",
  "73300",
  "73220",
  "73200",
  "73100",
  "73000",
  "72900",
  "72820",
  "72800",
  "70720",
  "62010",
  "62112"
];
function sign(params) {
  let joined = "";
  for (const key of Object.keys(params).sort()) {
    joined += key + "=" + (params[key] ?? "");
  }
  return createHash("md5").update(joined + SIGN_KEY, "utf8").digest("hex");
}
function stableHash(s) {
  let h = 0;
  for (const ch of String(s)) {
    const cp = ch.codePointAt(0);
    h = Math.imul(h, 31) + cp >>> 0;
  }
  return h | 0;
}
function requestHeaders(bookID = "") {
  let h = 0;
  if (bookID) h = stableHash(bookID);
  const idx = Math.abs(h) % VERSIONS.length;
  const headers = {
    AUTHORIZATION: "",
    "app-version": VERSIONS[idx],
    "application-id": "com.****.reader",
    channel: "unknown",
    "net-env": "1",
    platform: "android",
    "qm-params": "",
    reg: "0"
  };
  headers.sign = sign(headers);
  headers["User-Agent"] = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
  return headers;
}
function queryEncode(params) {
  return Object.keys(params).sort().map((key) => `${escapeRFC3986(key)}=${escapeRFC3986(params[key] ?? "")}`).join("&");
}
function escapeRFC3986(s) {
  let out = "";
  for (const byte of Buffer.from(String(s), "utf8")) {
    if (byte >= 65 && byte <= 90 || byte >= 97 && byte <= 122 || byte >= 48 && byte <= 57 || byte === 45 || byte === 95 || byte === 46 || byte === 126) {
      out += String.fromCharCode(byte);
    } else if (byte === 32) {
      out += "+";
    } else {
      out += "%" + byte.toString(16).toUpperCase().padStart(2, "0");
    }
  }
  return out;
}
function safeFilename(name) {
  let s = String(name).replace(/[<>:"/\\|?*]/g, "");
  s = s.replace(/^[. ]+|[. ]+$/g, "");
  return s || "book";
}

// worker/fanqie.js
import { createHash as createHash3, randomBytes as randomBytes2, randomUUID } from "node:crypto";
import { gunzipSync } from "node:zlib";

// worker/fanqie-sign.js
import { createCipheriv, createDecipheriv, createHash as createHash2, randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
var APP_ID = "1967";
var CHANNEL_ID = "1588093228";
var GORGON_SDK_VERSION = 67503104;
var MEDUSA_SIGN_KEY = Buffer.from("8ebdfa3806ecc5cee79423e6029ed82540bc2218bb7eaef71cb691f7aa8aa2f5", "hex");
var MEDUSA_AES_KEY = Buffer.from("f1593376766ea98d34f31b057a9d5be4", "hex");
var MEDUSA_AES_IV = Buffer.from("1fe109a4125283f418de9e051a969e12", "hex");
var MEDUSA_SBOX = Buffer.from(
  "+n0Ia5xZs0sEXznQOEqRmQBnpiCf9U2Ccybu3xhmgzOAAxn72f6uqqmwUsYL83klTni0NqxdGieeiNu9PGPsSRXBMB/cuFbUbM3KCUPINaPvHvSW0vwOcnuUhNHqRVpiAj/TEoE0K91+5ijypUYTATsh9mE3KSoN7Yyvv51cuyR2D3XkU4nhmI2xmmVwT1RMWKtub4sjxAcRDLrPoKSO2AU9FLLadMPX577Wf95IFj6FkKFVt3dCIsmGUC4X+WQxLJvxbRxEaOPpqJOXyzJX6+Vxaq3AzMfF/WAdoi1Hp+JRaV56zgpBtpWP97mH4DoGEIq1+FvV8LyS/3wvwugbQOwb2r26mJEMsiuDQTRn+wrYdrVGBVlhI3WQhyrjUBVMrLF5667llUcEaPCGPVGLD8qO5LlO8hKCvA7V9+8oJc9bXelqVQLhM76T5/WtnT45JKji+hdX0HoNCDDWuKON/QeaxB5uImSX0h2wv0VmP2zd2yeApxHcpsVS+MC2yFwAc2B7oBkTqsk1SEvTpM2fmfMQREBUfin0Bh+iq6EvPPavhWI2IX9e3yAas7Tm/3KEj2UmlFp36kN4x0rMLBRrxuh0U/zUHM4xcAMYjJY4MonxOl/X+alpt2M3WMI7w3HLnpIBigtNiJu7T21v4P6lSd5WFgntnMEt7oF92XzRLkJbTcGmXepE/UVOG6E/0YnhfS+q26utWcuxzpooyeD2cDlK1/8w9d28VzsRjbLuALbmGlp8+d7EzS6Au7lMpZ+ECMZvQmzwJ+eLOpxR+2chdUExp8ogQyq3v9l68rX4jCwjg0+PYKAEEzcU4wHFY2ZcdIHfWL1okD3SszT0GZMyKdZJrg1L2AeerB4tC0C4crp2EHGo5FYdSP7lwkeR2ocmnR+Ia8CYviUJlzOjhRZef9xuVOn3qcjow3fQgivsAmKKkg4+sA8F8/GWeDiGNhg8JM8KtFPMYWWkx5TVFX5t73kiNRJqjlIGVXtGZFCV4gzt0xcDopuZ6xz8r9Rzafpf9ywev8jh8592gHFIqpStZPuJxmDDMrNN0uBE3V+oscdoIzTJbRJ/t+sVvqnReJOgDJKk10fjisJwqyZBmnmn2BSFj8BvVtCMEbkuPOKdzw7eA11GPs04Qw8zWtkaZWwiO/wwpojqN6K0jY5RnNZA7vn4hPSul+nKCkVnVwQvg1zVxcSCtqORmB9KrJaBbssbCQivGJVJfVTt+hYxOtq4ZvWl8f4QAQZ0zGPffCgl9s6yT4vlvIdpu4YhBwA25wtQWZsc6GJYGWHyvSdeuh3mmUI9DSq13Fsp8C1MU3tqc04/df9LoTUXVXI5INOw/e8C7Hd+5CvbkMEFnnrUUmskEw==",
  "base64"
);
var BRANCH2_ORDERS = Buffer.from(
  "0f0704000908030a060b050d0e010c020f05080c0009020103070e060b0a0d04060500070c000a04080f010b0d09020e060b02050403080101070a000d0c090e0d070e0f0b0208030c0509010004060a0d0902060f0b0a040807000c0503010e0c090f07060f030e020d0405010b0a000c050a090e0802040407030f01060b000b0f0408020a0700090d06010e03050c0b060a0508020c03070f0e090d0001040906080f050800040a0b030d01020c0e090d0c0604070a03030f00080105020e01000d0f090a0b0e0402080703060c0501080a0c0f0905060b000304020e070d04080f000c0f0e0d0a01060207090503040205080d0b0a0606000e0f070c09030a08040f000b01060d0c0709030e05020a070b050f00020e0108030d0c0609040d070f08050f06040b0a0e0c090002030d0c020704010b0e0e08060f09050003",
  "hex"
);
var BRANCH2_SV = [
  2813263392,
  1900671446,
  1206176263,
  3920990055,
  2478384350,
  3323252981,
  951050479,
  2998644083,
  3796124867,
  2637884571,
  3749394404,
  3635506496,
  4172034488,
  1991878923,
  836252654,
  2503986788,
  892704164,
  1175044411,
  915558408,
  2355956005,
  1576386935,
  486274347,
  2320476144,
  290235230,
  2173958532,
  2054850355,
  829076693,
  1008783305,
  2799191123,
  974671884,
  2039399546,
  2544331560,
  1724186518,
  1366385731,
  231930939,
  3043585447,
  3152755397,
  1548997124,
  3542485198,
  1920580076,
  4095250127,
  4158100443,
  858571921,
  2876681749,
  2615928615,
  413143940,
  1542060199,
  1603315540,
  968254400,
  912735363,
  2090005780,
  2642253015,
  3806910890,
  1602133673,
  2059224401,
  1453196762,
  1084380722,
  1039509925,
  3132325248,
  1161987804,
  1063079544,
  64468829,
  2986232567,
  2779457187
];
var BRANCH0_IV = [3299313024, 3015769401, 3314308742, 3383376807, 4121406962, 2520526545];
var BRANCH0_TT = [
  3954593711,
  128638146,
  3476129727,
  3759225087,
  1829502207,
  1513137086,
  3021657656,
  873991864,
  4063488879,
  2980414668,
  3435335111,
  1204935505,
  3579204574,
  1890078625,
  1464286226,
  4151247496,
  738688778,
  3658336976,
  4223168364,
  4257533696,
  1753874957,
  3866543782,
  2362848139,
  440175886,
  3437801579,
  1792077067,
  2689738519,
  3698437251,
  579197809,
  3585400230,
  1936688720,
  1700802668,
  1635574438,
  3827515774,
  172024131,
  1414414386,
  2296380202,
  1902910176,
  1279687304,
  95566771,
  3788552294,
  3131301048,
  2922607827,
  3275233872,
  386070363,
  4268598120,
  4038381384,
  1309670328,
  1923797261,
  650459709,
  4072464630,
  3025499521,
  1243971549,
  2352054946,
  2869640070,
  1029569300,
  1326462516,
  3548074711,
  1146027798,
  3943314385,
  1822977902,
  2640807,
  137919738,
  1605596550
];
var BRANCH0_INIT = [2059030472, 1729520903, 1677982208, 873419055, 984304912, 3005047866, 2874125293, 2152413264];
var BRANCH0_ROUNDS = [
  [101, 5, 7, 6, 3, 2, 1, 0, 5, 4, 3],
  [96, 0, 6, 7, 5, 3, 2, 1, 5, 4, 4],
  [96, 7, 6, 2, 1, 4, 0, 5, 4, 3, 5],
  [99, 3, 6, 2, 4, 5, 1, 0, 0, 7, 6],
  [96, 0, 5, 6, 7, 3, 1, 2, 5, 4, 4],
  [100, 2, 0, 3, 5, 4, 6, 7, 2, 1, 5]
];
var AES_CON2 = [
  [1, 0, 2, 3],
  [2, 0, 3, 1],
  [0, 1, 3, 2],
  [1, 0, 2, 3]
];
var AES_ORDER = [
  [0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3],
  [0, 9, 14, 15, 4, 13, 2, 7, 8, 1, 6, 3, 12, 5, 10, 11],
  [0, 9, 14, 7, 4, 13, 2, 11, 8, 1, 6, 3, 12, 5, 10, 15],
  [0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3]
];
var AES_INIT_WORD = [3389152732, 2185086278, 3376547203, 3264750175];
var TT_CONST = Buffer.from(
  "4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58",
  "hex"
);
var TT_PREFIX = Buffer.from(
  "3176c9b6d71579d7e82179c9e7cbde787b54d541bad3b15f2e8fed92293fa25a",
  "hex"
);
var TT_MAGIC = Buffer.from([116, 99, 5, 16, 0, 0]);
function rol32(v, n) {
  n &= 31;
  v >>>= 0;
  if (!n) return v;
  return (v << n | v >>> 32 - n) >>> 0;
}
function ror32(v, n) {
  n &= 31;
  v >>>= 0;
  if (!n) return v;
  return (v >>> n | v << 32 - n) >>> 0;
}
function ror64(v, n) {
  v = BigInt.asUintN(64, v);
  n = BigInt(n & 63);
  if (n === 0n) return v;
  return BigInt.asUintN(64, v >> n | v << 64n - n);
}
function add64(a, b) {
  return BigInt.asUintN(64, a + b);
}
function bitReverse(v) {
  let r = 0;
  for (let i = 0; i < 8; i++) r = (r << 1 | v >> i & 1) & 255;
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
  return createHash2("md5").update(data).digest();
}
function sha512(data) {
  return createHash2("sha512").update(data).digest();
}
function getIv(iv, data) {
  let value = iv >>> 0;
  for (let i = 0; i < data.length; i++) {
    const b = data[i];
    if ((i & 1) === 0) {
      value = (value >>> 4 ^ value ^ value << 6 >>> 0 ^ b) >>> 0;
    } else {
      const inner = (value >>> 7 ^ value ^ (b | value << 12 >>> 0)) >>> 0;
      value = ~inner >>> 0;
    }
  }
  return value;
}
function sumMd5(data) {
  let check = 539100192;
  for (let i = 0; i < 12; i++) {
    let temp;
    if ((i & 1) === 0) {
      temp = (check >>> 3 ^ check) >>> 0;
      check = (data[i] ^ check << 7 >>> 0) >>> 0;
    } else {
      temp = (check >>> 5 ^ check) >>> 0;
      check = ~(data[i] | check << 11 >>> 0) >>> 0;
    }
    check = (check ^ temp) >>> 0;
  }
  return ((check | 4) ^ 16777216) >>> 0;
}
function sm3(msg) {
  const h = [1937774191, 1226093241, 388252375, 3666478592, 2842636476, 372324522, 3817729613, 2969243214];
  const data = Buffer.concat([Buffer.from(msg), Buffer.from([128])]);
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
      const tj = j < 16 ? 2043430169 : 2055708042;
      const ss1 = rol32(rol32(a, 12) + e + rol32(tj, j) >>> 0, 7);
      const ss2 = (ss1 ^ rol32(a, 12)) >>> 0;
      const tt1 = sm3ff(j, a, b, c) + d + ss2 + wp[j] >>> 0;
      const tt2 = sm3gg(j, e, f, g) + hh + ss1 + w[j] >>> 0;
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
  return (x & y | x & z | y & z) >>> 0;
}
function sm3gg(j, x, y, z) {
  if (j < 16) return (x ^ y ^ z) >>> 0;
  return (x & y | ~x >>> 0 & z) >>> 0;
}
function sm3p0(x) {
  return (x ^ rol32(x, 9) ^ rol32(x, 17)) >>> 0;
}
function sm3p1(x) {
  return (x ^ rol32(x, 15) ^ rol32(x, 23)) >>> 0;
}
var UNRESERVED = /* @__PURE__ */ new Set(["-", "_", ".", "!", "~", "*", "'", "(", ")"]);
function encodeComponent(value) {
  const raw = Buffer.from(String(value), "utf8");
  let out = "";
  for (const c of raw) {
    if (c >= 65 && c <= 90 || c >= 97 && c <= 122 || c >= 48 && c <= 57 || UNRESERVED.has(String.fromCharCode(c))) {
      out += String.fromCharCode(c);
    } else {
      out += "%" + c.toString(16).toUpperCase().padStart(2, "0");
    }
  }
  return out;
}
function encodeQuery(pairs) {
  return pairs.map(([k, v]) => encodeComponent(k) + "=" + encodeComponent(v)).join("&");
}
function drawEntropy(nowMillis) {
  const buf = randomBytes(16);
  const n = buf.readBigUInt64LE(0);
  return {
    EnvLaunch: 100 + Number(n % 21n),
    EnvPID: 10001 + buf.readUInt16LE(8) % 2e3,
    NowSecs: Math.floor(nowMillis / 1e3),
    MessageRandom: buf.readUInt32LE(0),
    Random: buf.readUInt32LE(4),
    PackedRandom: buf.readUInt32LE(8),
    GorgonRandom: buf.readUInt16LE(12),
    HeliosRandom: buf.readUInt32LE(12)
  };
}
function rc4Gorgon(data, key) {
  const s = Array.from({ length: 256 }, (_, i2) => i2);
  let j = 0;
  for (let i2 = 0; i2 < 256; i2++) {
    j = j + s[i2] + key[i2 % key.length] & 255;
    s[i2] = s[j];
  }
  const out = Buffer.alloc(data.length);
  let i = 0;
  j = 0;
  for (let n = 0; n < data.length; n++) {
    i += 1;
    const x = s[i & 255];
    j = j + x & 255;
    const y = s[j & 255];
    s[i & 255] = y;
    out[n] = data[n] ^ s[y + y & 255];
  }
  return out;
}
function xGorgon(query, body, khronos, rand) {
  const queryMd5 = md5Raw(Buffer.from(query, "utf8"));
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  const payload = Buffer.concat([queryMd5.subarray(0, 4), bodyMd5.subarray(0, 4), Buffer.alloc(4), le32(GORGON_SDK_VERSION), be32(khronos)]);
  const r = rand >>> 0;
  const key = Buffer.from([74, 64, 22, r >>> 8 & 255, 71, 108, 1, r & 255]);
  const out = rc4Gorgon(payload, key);
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const value = out[i];
    const swapped = (value >>> 4 | value << 4) & 255;
    const nxt = i + 1 < n ? out[i + 1] : out[0];
    out[i] = ~(bitReverse(nxt ^ swapped) ^ 20) & 255;
  }
  return Buffer.concat([Buffer.from([132, 4, r & 255, r >>> 8 & 255, 64, 1]), out]).toString("hex");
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
  const text = Buffer.from(`${khronos >>> 0}-${CHANNEL_ID}-${APP_ID}`, "utf8");
  const fill = 16 - text.length % 16;
  const size = Math.floor((text.length + 1 + 15) / 16) * 16;
  const out = Buffer.alloc(size, fill);
  text.copy(out, 0);
  return out;
}
function assembleHelios(khronos, rand) {
  const r = rand >>> 0;
  const digest2 = md5Raw(Buffer.concat([le32(r), Buffer.from(APP_ID, "utf8")]));
  const ascii = Buffer.from(digest2.toString("hex"), "latin1");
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
  return Buffer.concat([le32(r), ...blocks]).toString("base64");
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
  return varint(tag << 3 | wire);
}
function protoBytes(tag, body) {
  if (!body || body.length === 0) return Buffer.alloc(0);
  const b = Buffer.from(body);
  return Buffer.concat([protoKey(tag, 2), varint(b.length), b]);
}
function protoString(tag, s) {
  return protoBytes(tag, Buffer.from(String(s), "utf8"));
}
function zigzag(value) {
  const v = BigInt(value);
  const left = BigInt.asUintN(64, v << 1n);
  const sign2 = v < 0n ? 0xffffffffffffffffn : 0n;
  return left ^ sign2;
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
      const t = (init >>> (rounds & 24) ^ box[b]) & 255;
      b = box[c];
      c = box[d];
      d = box[a];
      a = t;
    }
    rounds = rounds + 2 >>> 0;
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
  let v = x << 1 & 255;
  if (x & 128) v ^= 27;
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
    let n0 = source[at] >> 4 & 2;
    let n1 = n0 | source[at + 1] & 64;
    let n2 = n1 | source[at + 2] >> 2 & 1;
    let n3 = n2 | source[at + 3] << 3 & 255 & 128;
    let n4 = n3 | source[at + 4] >> 1 & 4;
    let n5 = n4 | source[at + 5] << 3 & 255 & 16;
    let n6 = n5 | source[at + 6] << 5 & 255 & 32;
    plaintext[i] = (n6 | source[at + 7] >> 4 & 8) & 255;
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
    out[at] = out[at] & 223 | k << 4 & 32;
    out[at + 1] = out[at + 1] & 191 | k & 64;
    out[at + 2] = out[at + 2] & 251 | k << 2 & 4;
    out[at + 3] = out[at + 3] & 239 | k >> 3 & 16;
    out[at + 4] = out[at + 4] & 247 | k + k & 255 & 8;
    out[at + 5] = out[at + 5] & 253 | k >> 3 & 2;
    out[at + 6] = out[at + 6] & 254 | k >> 5 & 1;
    out[at + 7] = out[at + 7] & 127 | k << 4 & 128;
  }
  return Buffer.concat([Buffer.from([blockBytes[31]]), out]);
}
function branchOf(querySm3, bodyMd5, ts) {
  let iv = getIv(539167016, querySm3);
  iv = getIv(iv, bodyMd5);
  iv = getIv(iv, ts);
  const low = iv & 15;
  return low - ((low * 171 >>> 9) * 3 >>> 0) >>> 0;
}
function expandWords(data) {
  const di = [];
  for (let off = 0; off + 3 < data.length; off += 4) di.push(data.readUInt32BE(off));
  let di0 = di[0];
  for (let i = 0; i < 112; i++) {
    const di1 = di[i + 1];
    const di14 = di[i + 14];
    const r1 = (rol32(di1, 14) ^ rol32(di1, 25) ^ di1 >>> 3) >>> 0;
    const r2 = (rol32(di14, 13) ^ rol32(di14, 15) ^ di14 >>> 10) >>> 0;
    di.push(di0 + di[i + 9] + r1 + r2 >>> 0);
    di0 = di1;
  }
  return di;
}
function mixRounds(state, rounds, di, tt, ivV1) {
  state = state.slice();
  for (let i = 0; i < rounds[0]; i++) {
    const base = ivV1 + i >>> 0;
    const w = di[base & 127];
    const n1 = ((state[rounds[3]] ^ state[rounds[4]]) & state[rounds[1]] ^ state[rounds[3]]) >>> 0;
    const n2 = (rol32(state[rounds[1]], 26) ^ rol32(state[rounds[1]], 21) ^ rol32(state[rounds[1]], 7)) >>> 0;
    const n4 = w + n1 + n2 + tt[base & 63] + state[rounds[5]] >>> 0;
    const n5 = (rol32(state[rounds[2]], 30) ^ rol32(state[rounds[2]], 19) ^ rol32(state[rounds[2]], 10)) >>> 0;
    const n6 = (state[rounds[2]] & state[rounds[6]] | (state[rounds[2]] | state[rounds[6]]) & state[rounds[7]]) >>> 0;
    const n7 = n5 + n6 >>> 0;
    const old = state[rounds[9]];
    const last = state[state.length - 1];
    state = [last, ...state.slice(0, -1)];
    state[rounds[10]] = n7 + n4 >>> 0;
    state[rounds[8]] = old + n4 >>> 0;
  }
  return state;
}
function branch0F13(querySm3, bodyMd5, ts, khronos, ivV0) {
  const ivV1 = BRANCH0_IV[Math.min(ivV0, BRANCH0_IV.length - 1)];
  const countV1 = ivV1 + khronos + 1 & 255;
  const countV2 = ivV1 + khronos >>> 0;
  const tt = BRANCH0_TT.map((v) => ror32(v, countV1));
  const n0 = countV2 + 2 & 7;
  const seed = [250, 69, 97, 215];
  const pad = Buffer.from(seed.map((s) => (s | s << 8) >>> n0 & 255));
  const data = Buffer.concat([querySm3, bodyMd5, ts, pad, Buffer.from("00000000000001a0", "hex")]);
  const di = expandWords(data);
  const init = BRANCH0_INIT.map((v) => ror32(v, countV2 & 31));
  const d = mixRounds(init.slice(), BRANCH0_ROUNDS[ivV0], di, tt, ivV1);
  const ret = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) ret.writeUInt32BE(d[i] + init[i] >>> 0, i * 4);
  for (let i = 0; i < 16; i++) ret[i] ^= ret[16 + i];
  return Buffer.concat([ret.subarray(0, 16), le32(sumMd5(ret.subarray(0, 16)))]);
}
function md5V3Step(kind, a, b, c, d, m, shift, constant) {
  let f;
  if (kind === 0) f = (b & c | ~b >>> 0 & d) >>> 0;
  else if (kind === 1) f = (b & d | c & ~d >>> 0) >>> 0;
  else if (kind === 2) f = (b ^ c ^ d) >>> 0;
  else f = (c ^ (b | ~d >>> 0)) >>> 0;
  return b + rol32(a + f + m + constant >>> 0, shift) >>> 0;
}
function md5SumV3(message, countV2, orders, countV1) {
  const sv = BRANCH2_SV.map((v) => ror32(v, countV1));
  const start = [ror32(2044785403, countV2), ror32(3367314800, countV2), ror32(3955423437, countV2), ror32(2081443219, countV2)];
  const endCount = countV2 + 6 & 255;
  const end = [ror32(431900774, endCount), ror32(3898181300, endCount), ror32(3785044590, endCount), ror32(1909577684, endCount)];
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
    le32(start[0] + a >>> 0 ^ end[0]),
    le32(start[1] + b >>> 0 ^ end[1]),
    le32(start[2] + c >>> 0 ^ end[2]),
    le32(start[3] + d >>> 0 ^ end[3])
  ]);
  return Buffer.concat([words, le32(sumMd5(words))]);
}
function branch2F13(iv, querySm3, bodyMd5, ts, khronos) {
  const v = (iv & 13) * 86;
  const ivV0 = (v >>> 15 & 255) + (v >>> 8 & 255) >>> 0;
  const n1s = [2306929307, 3948190847, 2961647323, 3557602790, 3908393444];
  const n1 = n1s[Math.min(ivV0, n1s.length - 1)];
  const countV1 = n1 + khronos + 1 & 255;
  const countV2 = n1 + khronos >>> 0;
  const shift = countV2 + 5 & 7;
  const seed = [132, 150, 119, 157, 212, 21, 11, 248];
  const pad = Buffer.from(seed.map((s) => (s | s << 8) >>> shift & 255));
  const data = Buffer.concat([querySm3, bodyMd5, ts, pad, Buffer.from("a0010000", "hex")]);
  const begin = ivV0 << 6;
  return md5SumV3(data, countV2, BRANCH2_ORDERS.subarray(begin, begin + 64), countV1);
}
function hashF13(querySm3, bodyMd5, ts, khronos) {
  let iv = getIv(539167016, querySm3);
  iv = getIv(iv, bodyMd5);
  iv = getIv(iv, ts);
  const low = iv & 15;
  const ivV0 = low * 171 >>> 9;
  const branch = low - ivV0 * 3 >>> 0;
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
    const at = i * 4 & 28;
    const d0 = key[at];
    const d1 = key[at + 1];
    let d2 = ((data[i] << 4 | data[i] >> 4) & 255) + d0 & 255;
    d2 = ~d2 & 255 ^ d1;
    d2 = (d2 << 3 | d2 >> 5) & 255;
    d2 = d2 + d1 & 255;
    d2 ^= d0;
    encoded[n - i - 1] = ~d2 & 255;
  }
  const last = encoded[n - 1] ^ encoded[n - 2];
  const first = encoded[0];
  encoded[0] = (~last & 255) + first & 255;
  encoded[1] = (encoded[0] ^ encoded[n - 1] ^ 254) + encoded[1] & 255;
  const shifted = (encoded[1] << 3 | encoded[1] >> 5) & 255;
  const fix2 = (last - first ^ (shifted ^ 2)) & 255;
  encoded[2] = encoded[2] + fix2 & 255;
  for (let i = 0; i < n - 4; i++) {
    const sh = (encoded[i + 2] << 3 | encoded[i + 2] >> 5) & 255;
    const temp = sh ^ encoded[i + 1] ^ i + 3 & 255;
    encoded[i + 3] = (~temp & 255) + encoded[i + 3] & 255;
  }
  encoded[n - 1] ^= encoded[n - 2];
  let s = 0;
  for (let i = 1; i < n; i++) s = s + encoded[i] >>> 0;
  encoded[0] = (encoded[0] ^ encoded[1]) + (s & 255) & 255;
  return encoded;
}
function keyHash(signKey, rand) {
  const r = rand >>> 0;
  const h = sm3(Buffer.concat([signKey, le32(r), signKey]));
  const d1 = r >>> 16 & 255;
  let d2 = (d1 << 11 | r >>> 24) >>> 0;
  d2 = (d2 ^ d1 >>> 5) >>> 0;
  d2 = (d2 ^ d1) >>> 0;
  d2 = ~d2 >>> 0;
  return [h, le32(d2)];
}
function deviceProto(deviceId) {
  return Buffer.concat([
    protoSint(1, 1),
    protoSint(2, 2),
    protoString(3, APP_ID),
    protoString(4, deviceId),
    protoString(5, "Ai6svO3PyrwDOUSmO6ZcResxu"),
    protoString(6, "!noperm!"),
    protoSint(7, -888888),
    protoSint(8, -888888),
    protoSint(9, 3),
    protoSint(10, -888888),
    protoString(11, "!notset!"),
    protoString(12, "Asia/Shanghai,8"),
    protoString(13, "zh_CN"),
    protoSint(14, 4),
    protoFloat(16, 255.24993896484375),
    protoFloat(17, 35.58599090576172),
    protoFloat(18, 3.467449188232422),
    protoFloat(19, 3.467449188232422),
    protoFloat(20, 255.1754913330078),
    protoFloat(21, 42.17544174194336),
    protoString(22, "16"),
    protoSint(23, 41),
    protoSint(24, 36),
    protoSint(25, 1728388016635),
    protoSint(26, 1728388016635),
    protoSint(27, 1728388016635),
    protoSint(28, 1728388016637),
    protoSint(29, -1),
    protoString(30, "25053RT47C"),
    protoString(31, "Redmi"),
    protoString(32, "25053RT47C"),
    protoString(33, "25053RT47C"),
    protoString(34, "Xiaomi"),
    protoString(35, "Redmi"),
    protoString(36, "Redmi"),
    protoSint(38, 31)
  ]);
}
function assembleMedusa(rawUrl, body, khronos, deviceId, versionName, entropy) {
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  const q = rawUrl.indexOf("?");
  const queryRaw = q >= 0 ? rawUrl.slice(q + 1) : "";
  const querySm3 = sm3(Buffer.from(queryRaw, "utf8"));
  const ts = le32(khronos);
  const queryBodyTs = hashF13(querySm3, bodyMd5, ts, khronos);
  const check = ((querySm3[0] & 63) << 14 | 402653185 | (queryBodyTs[0] & 63) << 8) >>> 0;
  const nested = Buffer.concat([protoSint(1, 111), protoSint(2, 10), protoSint(3, 694367), protoSint(5, 586952199)]);
  const nested13 = Buffer.concat([protoSint(1, entropy.NowSecs), protoSint(2, -2), protoSint(4, 200)]);
  const env = Buffer.concat([
    protoSint(1, entropy.EnvLaunch),
    protoSint(2, 146331399),
    protoSint(3, 146331396),
    protoSint(5, 7),
    protoString(6, "v04.06.04.03-bugfix"),
    protoSint(7, entropy.EnvPID),
    protoBytes(12, deviceProto(deviceId)),
    protoBytes(13, nested13),
    protoString(14, versionName)
  ]);
  const queryHash = sm3(Buffer.concat([Buffer.from(queryRaw, "utf8"), bodyMd5, Buffer.from("none")]));
  const fixed1 = Buffer.from("f7e85ffad7d7dc3bd62ac87057cf6118", "hex");
  const fixed2 = Buffer.from("4001000000000000", "hex");
  const message = Buffer.concat([
    protoBytes(1, fixed1),
    protoSint(2, 3),
    protoSint(3, entropy.MessageRandom >>> 0),
    protoString(4, APP_ID),
    protoString(5, deviceId),
    protoString(6, CHANNEL_ID),
    protoString(7, versionName),
    protoString(8, "v04.06.04-ml-android"),
    protoSint(9, 67503104),
    protoBytes(10, fixed2),
    protoSint(12, khronos >>> 0),
    protoBytes(13, queryBodyTs),
    protoBytes(14, querySm3.subarray(0, 6)),
    protoBytes(15, nested),
    protoString(16, "AXYQOS6n2m60x1fVZHIrH3iol"),
    protoSint(17, khronos >>> 0),
    protoBytes(19, queryHash),
    protoString(20, "none"),
    protoSint(21, 312),
    protoBytes(23, env),
    protoString(24, '{"cmr":16777216,"cmr2":16777216,"un_h":1879194040,"vpn":0,"kd":0,"fkd":3672518972,"pd":-1872573247,"dyn":"","do":0,"tk":true}')
  ]);
  const [h, seed] = keyHash(MEDUSA_SIGN_KEY, entropy.Random >>> 0);
  const transformed = Buffer.concat([fixed2, xmxor(message, h)]);
  transformed.reverse();
  for (let i = 0; i < transformed.length; i++) transformed[i] ^= seed[3 - (i & 3)];
  const packed = Buffer.concat([
    Buffer.from([53]),
    le32(entropy.PackedRandom >>> 0),
    le32(check),
    transformed,
    Buffer.from([entropy.Random >>> 16 & 255, entropy.Random >>> 24 & 255])
  ]);
  const encrypted = aesEncryptMedusa(packed, MEDUSA_AES_IV, khronos >>> 0);
  const version = Buffer.from("03000000f7e85ffad7d7dc3bd62ac87057cf6118", "hex");
  const prefix = Buffer.alloc(20);
  for (let i = 0; i < 5; i++) prefix.writeUInt32LE((version.readUInt32LE(i * 4) ^ khronos >>> 0) >>> 0, i * 4);
  const out = Buffer.concat([
    prefix,
    Buffer.from([entropy.Random & 255, entropy.Random >>> 8 & 255, 0, 1]),
    encrypted
  ]);
  return out.toString("base64");
}
function signRequest(path, pairs, deviceId, versionName, body = null, nowMillis = Date.now()) {
  const entropy = drawEntropy(nowMillis);
  const bodyMd5 = body ? md5Raw(body) : Buffer.alloc(16);
  let query = "";
  let ticket = 0;
  let khronos = 0;
  for (let offset = 0; offset < 32; offset++) {
    ticket = nowMillis + offset;
    khronos = Math.floor(ticket / 1e3) >>> 0;
    const withTicket = pairs.concat([["ts", String(khronos)], ["_rticket", String(ticket)]]);
    query = encodeQuery(withTicket);
    const digest2 = sm3(Buffer.from(query, "utf8"));
    if (branchOf(digest2, bodyMd5, le32(khronos)) !== 1) break;
  }
  if (!entropy.NowSecs) entropy.NowSecs = khronos;
  const rawUrl = "https://reading.snssdk.com" + path + "?" + query;
  const headers = {
    Accept: "application/json; charset=utf-8,application/x-protobuf",
    "x-xs-from-web": "0",
    "x-ss-req-ticket": String(ticket),
    "x-tt-request-tag": "t=0;n=0",
    "sdk-version": "2",
    "passport-sdk-version": "50561",
    "x-vc-bdturing-sdk-version": "3.7.2.cn",
    "x-khronos": String(khronos),
    "x-ladon": be32(khronos).toString("base64"),
    "x-argus": le32(khronos).toString("base64"),
    "x-gorgon": xGorgon(query, body, khronos, entropy.GorgonRandom),
    "x-helios": assembleHelios(khronos, entropy.HeliosRandom),
    "x-medusa": assembleMedusa(rawUrl, body, khronos, deviceId, versionName, entropy)
  };
  if (body) {
    headers["Content-Type"] = "application/json; charset=UTF-8";
    headers["x-ss-stub"] = md5Raw(body).toString("hex").toUpperCase();
  }
  return { query, headers };
}
function pkcs7Pad(data) {
  const pad = 16 - data.length % 16;
  return Buffer.concat([data, Buffer.alloc(pad, pad)]);
}
function aesCbcEncrypt(plain, key, iv) {
  const c = createCipheriv("aes-128-cbc", key, iv);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(pkcs7Pad(plain)), c.final()]);
}
function aesCbcDecrypt(ct, key, iv) {
  const d = createDecipheriv("aes-128-cbc", key, iv);
  d.setAutoPadding(false);
  const plain = Buffer.concat([d.update(ct), d.final()]);
  const pad = plain[plain.length - 1];
  if (pad < 1 || pad > 16 || pad > plain.length) throw new Error("bad padding");
  return plain.subarray(0, plain.length - pad);
}
function ttEncrypt(data) {
  const prefixHash = sha512(TT_PREFIX);
  const keyIv = sha512(Buffer.concat([prefixHash, TT_CONST]));
  const key = keyIv.subarray(0, 16);
  const iv = keyIv.subarray(16, 32);
  const plain = Buffer.concat([sha512(data), data]);
  return Buffer.concat([TT_MAGIC, TT_PREFIX, aesCbcEncrypt(plain, key, iv)]);
}
function gzipBody(data) {
  return gzipSync(data, { level: 6 });
}

// worker/fanqie.js
import { createCipheriv as createCipheriv2 } from "node:crypto";
var AID = "1967";
var VERSION_NAME = "6.1.7.32";
var VERSION_CODE = "61732";
var PKG = "com.dragon.read";
var CHANNEL = "xiaomi_1967_64";
var MODEL = "23127PN0CC";
var BRAND = "Xiaomi";
var OS_VERSION = "14";
var OS_API = "34";
var BUILD = "UKQ1.230804.001";
var REGISTER_HOST = "https://log5-applog-lq.fqnovel.com";
var READING_HOST = "https://reading.snssdk.com";
var CONTENT_HOST = "https://api5-normal-sinfonlinec.fqnovel.com";
var REGISTER_KEY = Buffer.from("ac25c67ddd8f38c1b37a2348828e222e", "hex");
var UA = `${PKG}/${VERSION_CODE} (Linux; U; Android ${OS_VERSION}; zh_CN; ${MODEL}; Build/${BUILD}; Cronet/TTNetVersion:8d40f833 2026-03-03 QuicVersion:21ac1950 2025-11-18)`;
var ALLOWED_HOSTS = /* @__PURE__ */ new Set([
  "fanqienovel.com",
  "www.fanqienovel.com",
  "changdunovel.com",
  "www.changdunovel.com",
  "fqnovel.com",
  "www.fqnovel.com",
  "log.snssdk.com",
  "log5-applog-lq.fqnovel.com",
  "reading.snssdk.com",
  "api5-normal-sinfonlinec.fqnovel.com",
  "api5-normal-sinfonlinea.fqnovel.com"
]);
var FanqieError = class extends Error {
  constructor(message, status = 502, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
};
function assertAllowed(url) {
  const u = new URL(url);
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new FanqieError("blocked upstream", 502);
  if (!ALLOWED_HOSTS.has(u.hostname)) throw new FanqieError("blocked upstream host", 502);
}
async function upstream(url, opts = {}) {
  assertAllowed(url);
  const res = await fetch(url, { ...opts, redirect: "manual" });
  return res;
}
function pkcs7(data) {
  const pad = 16 - data.length % 16;
  return Buffer.concat([data, Buffer.alloc(pad, pad)]);
}
function aesEncrypt(plain, key, iv) {
  const c = createCipheriv2("aes-128-cbc", key, iv);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(pkcs7(plain)), c.final()]);
}
function devicePairs(device) {
  return [
    ["iid", device.installId],
    ["device_id", device.deviceId],
    ["ac", "wifi"],
    ["channel", CHANNEL],
    ["aid", AID],
    ["app_name", "novelapp"],
    ["cdid", device.cdid],
    ["version_code", VERSION_CODE],
    ["version_name", VERSION_NAME],
    ["device_platform", "android"],
    ["os", "android"],
    ["ssmix", "a"],
    ["device_type", MODEL],
    ["device_brand", BRAND],
    ["language", "zh"],
    ["os_api", OS_API],
    ["os_version", OS_VERSION],
    ["manifest_version_code", VERSION_CODE],
    ["resolution", "1200*2670"],
    ["dpi", "460"],
    ["update_version_code", VERSION_CODE],
    ["host_abi", "arm64-v8a"],
    ["dragon_device_type", "phone"],
    ["pv_player", VERSION_CODE],
    ["compliance_status", "0"],
    ["need_personal_recommend", "1"],
    ["player_so_load", "1"],
    ["is_android_pad_screen", "0"],
    ["openudid", device.openudid]
  ];
}
function registerBody(identity, nowMs) {
  const header = {
    display_name: "\u756A\u8304\u514D\u8D39\u5C0F\u8BF4",
    update_version_code: 61732,
    manifest_version_code: 61732,
    app_version_minor: VERSION_NAME,
    aid: 1967,
    channel: CHANNEL,
    package: PKG,
    app_version: VERSION_NAME,
    version_code: 61732,
    os: "Android",
    os_version: OS_VERSION,
    os_api: 34,
    device_model: MODEL,
    device_brand: BRAND,
    device_manufacturer: BRAND,
    cpu_abi: "arm64-v8a",
    language: "zh",
    timezone: 8,
    access: "wifi",
    region: "CN",
    tz_name: "Asia/Shanghai",
    tz_offset: 28800,
    cdid: identity.cdid,
    openudid: identity.openudid,
    clientudid: identity.clientudid,
    ipv6_list: [],
    sim_serial_number: [],
    oaid: {
      req_id: identity.oaid,
      hw_id_version_code: "0",
      take_ms: "6",
      is_track_limited: "false",
      query_times: "1",
      id: identity.oaid,
      time: String(nowMs - 200)
    },
    oaid_may_support: true,
    req_id: identity.reqId,
    device_platform: "android",
    guest_mode: 0,
    is_system_app: 0,
    sdk_flavor: "china",
    device_id: "0",
    install_id: "0"
  };
  const plain = Buffer.from(
    JSON.stringify({ magic_tag: "ss_app_log", header, _gen_time: nowMs }),
    "utf8"
  );
  return ttEncrypt(gzipBody(plain));
}
var cached = null;
async function registerDevice() {
  const identity = {
    cdid: randomUUID(),
    openudid: randomBytes2(8).toString("hex"),
    clientudid: randomUUID(),
    oaid: randomUUID(),
    reqId: randomUUID()
  };
  const nowMs = Date.now();
  const body = registerBody(identity, nowMs);
  const url = `${REGISTER_HOST}/service/2/device_register/?req_id=${identity.reqId}&tt_data=a`;
  const res = await upstream(url, {
    method: "POST",
    headers: {
      "User-Agent": UA,
      "Content-Type": "application/octet-stream;tt-data=a",
      "log-encode-type": "gzip",
      "sdk-version": "2",
      "passport-sdk-version": "5051452",
      "x-vc-bdturing-sdk-version": "4.0.3.cn",
      "x-ss-dp": AID,
      "X-SS-STUB": createHash3("md5").update(body).digest("hex").toUpperCase()
    },
    body
  });
  const text = await res.text();
  let json2;
  try {
    json2 = JSON.parse(text);
  } catch {
    throw new FanqieError("\u756A\u8304\u8BBE\u5907\u6CE8\u518C\u5931\u8D25");
  }
  const deviceId = String(json2.device_id_str || json2.device_id || "");
  const installId = String(json2.install_id_str || json2.install_id || "");
  if (!deviceId || deviceId === "0" || !installId || installId === "0") {
    throw new FanqieError("\u756A\u8304\u8BBE\u5907\u6CE8\u518C\u672A\u8FD4\u56DE\u6709\u6548\u8BBE\u5907\u53F7");
  }
  return { deviceId, installId, cdid: identity.cdid, openudid: identity.openudid };
}
async function signedSend(host, path, device, extra, body) {
  const pairs = devicePairs(device).concat(extra || []);
  const signed = signRequest(path, pairs, device.deviceId, VERSION_NAME, body);
  const url = `${host}${path}?${signed.query}`;
  const headers = {
    "User-Agent": UA,
    "x-ss-dp": AID,
    lc: "101",
    Cookie: `store-region=; store-region-src=; install_id=${device.installId}; ttreq=`,
    "x-reading-request": `${Date.now()}-${randomBytes2(4).readUInt32BE(0) % 2147483647}`,
    ...signed.headers
  };
  const res = await upstream(url, {
    method: body ? "POST" : "GET",
    headers,
    body: body || void 0
  });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, buf };
}
async function registerContentKey(device) {
  const plain = Buffer.alloc(16);
  plain.writeBigUInt64LE(BigInt(device.deviceId), 0);
  plain.writeBigUInt64LE(0n, 8);
  const iv = Buffer.from(randomUUID().replace(/-/g, "").slice(0, 16), "ascii");
  const content = Buffer.concat([iv, aesEncrypt(plain, REGISTER_KEY, iv)]).toString("base64");
  const body = Buffer.from(JSON.stringify({ content, keyver: 0 }), "utf8");
  const { status, buf } = await signedSend(READING_HOST, "/reading/crypt/registerkey", device, [], body);
  if (status !== 200 || !buf.length) throw new FanqieError("\u756A\u8304\u6B63\u6587\u5BC6\u94A5\u6CE8\u518C\u5931\u8D25");
  let json2;
  try {
    json2 = JSON.parse(buf.toString("utf8"));
  } catch {
    throw new FanqieError("\u756A\u8304\u6B63\u6587\u5BC6\u94A5\u54CD\u5E94\u65E0\u6CD5\u89E3\u6790");
  }
  const keyB64 = json2 && json2.data && json2.data.key;
  if (!keyB64) throw new FanqieError("\u756A\u8304\u6B63\u6587\u5BC6\u94A5\u6CE8\u518C\u672A\u8FD4\u56DE key");
  const raw = Buffer.from(keyB64, "base64");
  if (raw.length < 32) throw new FanqieError("\u756A\u8304\u6B63\u6587\u5BC6\u94A5\u957F\u5EA6\u5F02\u5E38");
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
  return String(s).replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function markupToText(markup) {
  const paras = [];
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while (m = re.exec(markup)) {
    const text = decodeEntities(m[1].replace(/<[^>]+>/g, "")).replace(/\u3000/g, " ").trim();
    if (text) paras.push(text);
  }
  if (!paras.length) {
    const text = decodeEntities(String(markup).replace(/<[^>]+>/g, "")).trim();
    if (text) return text;
  }
  return paras.join("\n");
}
function decryptChapter(contentB64, key, compressStatus) {
  const raw = Buffer.from(contentB64, "base64");
  if (raw.length <= 16) throw new FanqieError("\u7AE0\u8282\u5BC6\u6587\u8FC7\u77ED");
  let plain = aesCbcDecrypt(raw.subarray(16), key, raw.subarray(0, 16));
  if (compressStatus === 1 || plain[0] === 31 && plain[1] === 139) {
    try {
      plain = gunzipSync(plain);
    } catch {
    }
  }
  return plain.toString("utf8");
}
function parseFanqieInput(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^\d{6,}$/.test(s)) return { kind: "id", id: s };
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
  if (!["fanqienovel.com", "www.fanqienovel.com", "changdunovel.com", "www.changdunovel.com", "fqnovel.com", "www.fqnovel.com"].includes(host)) {
    return null;
  }
  const qs = url.searchParams.get("book_id") || url.searchParams.get("bookId");
  if (qs && /^\d+$/.test(qs)) return { kind: "id", id: qs };
  const page = url.pathname.match(/\/page\/(\d+)/);
  if (page) return { kind: "id", id: page[1] };
  if (/^\/t\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return { kind: "short", url: url.toString() };
  return null;
}
async function resolveFanqieId(raw) {
  const parsed = parseFanqieInput(raw);
  if (!parsed) return null;
  if (parsed.kind === "id") return parsed.id;
  let current = parsed.url;
  for (let i = 0; i < 6; i++) {
    assertAllowed(current);
    const res = await fetch(current, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0" } });
    const loc = res.headers.get("location");
    if (loc) {
      current = new URL(loc, current).toString();
      const again2 = parseFanqieInput(current);
      if (again2 && again2.kind === "id") return again2.id;
      continue;
    }
    const again = parseFanqieInput(current);
    if (again && again.kind === "id") return again.id;
    break;
  }
  return null;
}
async function fanqieBook(bookId) {
  const pageUrl = `https://fanqienovel.com/page/${bookId}`;
  const dirUrl = `https://fanqienovel.com/api/reader/directory/detail?bookId=${bookId}`;
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
    Accept: "application/json, text/plain, */*",
    Referer: pageUrl
  };
  const [pageRes, dirRes] = await Promise.all([
    upstream(pageUrl, { headers: { ...headers, Accept: "text/html" } }),
    upstream(dirUrl, { headers })
  ]);
  if (pageRes.status === 404) throw new FanqieError("\u4E66\u7C4D\u4E0D\u5B58\u5728", 404);
  if (!dirRes.ok) throw new FanqieError("\u756A\u8304\u76EE\u5F55\u83B7\u53D6\u5931\u8D25", 502);
  const dir = await dirRes.json();
  const data = dir && dir.data ? dir.data : dir;
  const chapters = [];
  const volumes = data && data.chapterListWithVolume || [];
  for (const vol of volumes) {
    if (!Array.isArray(vol)) continue;
    for (const ch of vol) {
      const id = String(ch.itemId || ch.item_id || "");
      if (!id) continue;
      chapters.push({
        id,
        title: String(ch.title || id),
        locked: ch.isChapterLock === true || ch.isChapterLock === "true"
      });
    }
  }
  if (!chapters.length && Array.isArray(data && data.allItemIds)) {
    for (const id of data.allItemIds) chapters.push({ id: String(id), title: String(id) });
  }
  if (!chapters.length) throw new FanqieError("\u4E66\u7C4D\u4E0D\u5B58\u5728\u6216\u76EE\u5F55\u4E3A\u7A7A", 404);
  let title = bookId;
  let author = "\u4F5A\u540D";
  if (pageRes.ok) {
    const html2 = await pageRes.text();
    const kw = html2.match(/<meta name="keywords" content="([^",]+)"/);
    if (kw) title = decodeURIComponent(kw[1]).trim() || title;
    const state = html2.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});/);
    if (state) {
      try {
        const json2 = JSON.parse(state[1]);
        const page = json2.page || json2;
        if (page.bookName) title = String(page.bookName);
        if (page.author || page.authorName) author = String(page.author || page.authorName);
      } catch {
      }
    }
    const authorMatch = html2.match(/"author"\s*:\s*"([^"]+)"/);
    if (author === "\u4F5A\u540D" && authorMatch) author = authorMatch[1];
  }
  return { platform: "fanqie", bookId, title, author, chapters };
}
function chapterNode(data, id) {
  if (!data || typeof data !== "object") return null;
  if (data[id] && typeof data[id] === "object") return data[id];
  return null;
}
function titleMatches(node, chapter) {
  if (!node || typeof node.title !== "string" || !node.title.trim()) return true;
  const norm = (s) => String(s || "").replace(/\s+/g, "");
  return norm(node.title) === norm(chapter.title);
}
async function fetchBatch(session, bookId, ids) {
  const extra = [
    ["book_id", String(bookId)],
    ["item_ids", ids.join(",")],
    ["key_register_ts", "0"],
    ["req_type", "1"]
  ];
  const { status, buf } = await signedSend(CONTENT_HOST, "/reading/reader/batch_full/v", session.device, extra, null);
  if (status !== 200 || !buf.length) return null;
  let json2;
  try {
    json2 = JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
  if (json2.code && json2.code !== 0) return { error: json2.message || String(json2.code), data: null };
  return { error: null, data: json2.data || {} };
}
async function fetchOne(session, bookId, id) {
  const extra = [
    ["book_id", String(bookId)],
    ["item_id", String(id)]
  ];
  const { status, buf } = await signedSend(CONTENT_HOST, "/reading/reader/full/v", session.device, extra, null);
  if (status !== 200 || !buf.length) return null;
  try {
    const json2 = JSON.parse(buf.toString("utf8"));
    if (json2.code && json2.code !== 0) return null;
    return json2.data || null;
  } catch {
    return null;
  }
}
function isTruncatedPreview(node, xhtml) {
  if (!node) return false;
  const total = Number(node.paragraphs_num);
  if (!Number.isFinite(total) || total <= 0) return false;
  const free = Number(node.free_para_nums);
  if (node.free_para_nums !== void 0 && Number.isFinite(free) && free < total) return true;
  const got = (String(xhtml || "").match(/<p\b/gi) || []).length;
  return got > 0 && got < total;
}
async function fetchStoryPost(session, postId) {
  const { status, buf } = await signedSend(CONTENT_HOST, "/reading/ugc/postdata/detail/v", session.device, [["post_id", String(postId)]], null);
  if (status !== 200 || !buf.length) return null;
  let json2;
  try {
    json2 = JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
  if (json2.code && json2.code !== 0) return null;
  const data = json2.data || {};
  let html2 = "";
  if (typeof data.content === "string") {
    try {
      const inner = JSON.parse(data.content);
      html2 = inner && inner.skeleton && inner.skeleton.data || "";
    } catch {
      html2 = data.content;
    }
  }
  if (!html2 && Array.isArray(data.text_exts)) {
    html2 = data.text_exts.map((x) => `<p>${String(x && x.text || "")}</p>`).join("");
  }
  const text = markupToText(html2);
  return text || null;
}
async function fanqieChapters(bookId, chapters) {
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
      const usable = (n) => n && n.content && n.content !== "Invalid" && titleMatches(n, ch);
      if (!usable(node)) {
        node = null;
        for (let attempt = 0; attempt < 3 && !usable(node); attempt++) {
          if (attempt > 0) session = await ensureSession(true);
          const one = await fetchOne(session, bookId, ch.id);
          node = one && one.content ? one : chapterNode(one, ch.id);
          if (node && !titleMatches(node, ch)) node = null;
        }
      }
      const content = node && node.content;
      if (!content || content === "Invalid") {
        throw new FanqieError(`\u7AE0\u8282\u672A\u80FD\u83B7\u53D6\u5168\u6587\uFF1A${ch.title}`);
      }
      let xhtml;
      try {
        xhtml = decryptChapter(content, session.key, Number(node.compress_status) || 0);
      } catch (err) {
        throw new FanqieError(`\u7AE0\u8282\u89E3\u5BC6\u5931\u8D25\uFF1A${ch.title}`);
      }
      let text = markupToText(xhtml);
      if (!text || text.length < 20) {
        throw new FanqieError(`\u7AE0\u8282\u6B63\u6587\u4E0D\u5B8C\u6574\uFF1A${ch.title}`);
      }
      if (isTruncatedPreview(node, xhtml)) {
        const postId = node.novel_data && node.novel_data.relative_post_id;
        let full = null;
        if (postId && String(postId) !== "0") {
          for (let attempt = 0; attempt < 2 && !full; attempt++) {
            try {
              full = await fetchStoryPost(session, postId);
            } catch {
              full = null;
            }
          }
        }
        const head = text.replace(/\s+/g, "").slice(0, 20);
        if (full && full.replace(/\s+/g, "").length > text.replace(/\s+/g, "").length && (!head || full.replace(/\s+/g, "").includes(head.slice(0, 10)))) {
          text = full;
        } else {
          throw new FanqieError(`\u7AE0\u8282\u53EA\u8FD4\u56DE\u4E86\u8BD5\u8BFB\u7247\u6BB5\uFF1A${ch.title}`);
        }
      }
      if (ch.locked && text.length < 400) {
        throw new FanqieError(`\u9501\u5B9A\u7AE0\u8282\u4ECD\u662F\u8BD5\u8BFB\u7247\u6BB5\uFF1A${ch.title}`);
      }
      out.push({ title: ch.title, text });
    }
  }
  return out;
}

// worker/qimao.js
import { connect } from "cloudflare:sockets";
import { gunzipSync as gunzipSync2, inflateSync, brotliDecompressSync } from "node:zlib";

// worker/qimao-crypto.js
import { createDecipheriv as createDecipheriv2 } from "node:crypto";
import { inflateRawSync } from "node:zlib";
var AES_KEY = Buffer.from("32343263636238323330643730396531", "hex");
function decrypt(text) {
  let raw;
  try {
    raw = Buffer.from(text, "base64");
  } catch {
    return text;
  }
  if (raw.length < 16 || (raw.length - 16) % 16 !== 0) return text;
  const iv = raw.subarray(0, 16);
  const cipher = raw.subarray(16);
  if (cipher.length === 0) return text;
  let plain;
  try {
    const decipher = createDecipheriv2("aes-128-cbc", AES_KEY, iv);
    decipher.setAutoPadding(false);
    plain = Buffer.concat([decipher.update(cipher), decipher.final()]);
  } catch {
    return text;
  }
  if (plain.length > 0) {
    const pad = plain[plain.length - 1];
    if (pad >= 1 && pad <= 16 && pad <= plain.length) {
      plain = plain.subarray(0, plain.length - pad);
    }
  }
  return plain.toString("utf8");
}
function findEOCD(bytes) {
  if (bytes.length < 22) return -1;
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (bytes.readUInt32LE(i) === 101010256) return i;
  }
  return -1;
}
function readZip(data) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const eocd = findEOCD(bytes);
  if (eocd < 0) throw new Error("\u538B\u7F29\u5305\u89E3\u6790\u5931\u8D25\uFF08\u627E\u4E0D\u5230 EOCD\uFF09");
  const count = bytes.readUInt16LE(eocd + 10);
  const cdOffset = bytes.readUInt32LE(eocd + 16);
  const entries = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (p + 46 > bytes.length || bytes.readUInt32LE(p) !== 33639248) {
      throw new Error("\u538B\u7F29\u5305\u89E3\u6790\u5931\u8D25\uFF08\u4E2D\u592E\u76EE\u5F55\u6761\u76EE\u7B7E\u540D\u4E0D\u5BF9\uFF09");
    }
    const method = bytes.readUInt16LE(p + 10);
    const compSize = bytes.readUInt32LE(p + 20);
    const nameLen = bytes.readUInt16LE(p + 28);
    const extraLen = bytes.readUInt16LE(p + 30);
    const commentLen = bytes.readUInt16LE(p + 32);
    const localOffset = bytes.readUInt32LE(p + 42);
    const name = bytes.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;
    if (localOffset + 30 > bytes.length || bytes.readUInt32LE(localOffset) !== 67324752) {
      throw new Error("\u538B\u7F29\u5305\u89E3\u6790\u5931\u8D25\uFF08\u672C\u5730\u5934\u7B7E\u540D\u4E0D\u5BF9\uFF09");
    }
    const lNameLen = bytes.readUInt16LE(localOffset + 26);
    const lExtraLen = bytes.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    const end = start + compSize;
    if (end > bytes.length) throw new Error("\u538B\u7F29\u5305\u89E3\u6790\u5931\u8D25\uFF08\u6761\u76EE\u6570\u636E\u8D8A\u754C\uFF09");
    const raw = bytes.subarray(start, end);
    let payload;
    if (method === 0) payload = raw;
    else if (method === 8) payload = inflateRawSync(raw);
    else throw new Error("\u4E0D\u652F\u6301\u7684\u538B\u7F29\u65B9\u5F0F " + method);
    entries.push({ name, data: payload });
  }
  return entries;
}
function unzipChapters(zipBytes) {
  const map = {};
  for (const entry of readZip(zipBytes)) {
    const chapterID = entry.name.endsWith(".txt") ? entry.name.slice(0, -4) : entry.name;
    map[chapterID] = decrypt(entry.data.toString("utf8"));
  }
  return map;
}

// worker/qimao.js
var ALLOWED = /* @__PURE__ */ new Set(["api-bc.wtzw.com", "api-ks.wtzw.com", "cdn.wtzw.com", "www.qimao.com"]);
var QimaoError = class extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
};
function assertHost(url) {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new QimaoError("blocked upstream");
  if (!ALLOWED.has(u.hostname) && !u.hostname.endsWith(".wtzw.com") && !u.hostname.endsWith(".qimao.com")) {
    throw new QimaoError("blocked upstream host");
  }
}
async function qimaoFetch(url, bookID) {
  const headers = requestHeaders(bookID);
  const raw = await httpsGet(url, headers);
  return new Response(raw.body, { status: raw.status, headers: { "Content-Type": raw.contentType || "application/octet-stream" } });
}
async function httpsGet(url, headers) {
  const u = new URL(url);
  assertHost(url);
  const socket = connect({ hostname: u.hostname, port: 443 }, { secureTransport: "on", allowHalfOpen: true });
  try {
    await socket.opened;
  } catch (err) {
    throw new Error("open " + (err && err.message ? err.message : String(err)));
  }
  const lines = [`GET ${u.pathname}${u.search} HTTP/1.1`, `Host: ${u.hostname}`, "Connection: close", "Accept-Encoding: identity"];
  for (const [name, value] of Object.entries(headers)) lines.push(`${name}: ${value}`);
  const writer = socket.writable.getWriter();
  try {
    await writer.write(new TextEncoder().encode(lines.join("\r\n") + "\r\n\r\n"));
  } catch (err) {
    throw new Error("write " + (err && err.message ? err.message : String(err)));
  }
  const reader = socket.readable.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    total += value.byteLength;
    if (total > 80 * 1024 * 1024) throw new QimaoError("\u4E03\u732B\u54CD\u5E94\u8FC7\u5927");
  }
  return parseHttp(Buffer.concat(chunks));
}
function parseHttp(buf) {
  const split = buf.indexOf("\r\n\r\n");
  if (split < 0) throw new QimaoError("\u4E03\u732B\u54CD\u5E94\u65E0\u6CD5\u89E3\u6790");
  const head = buf.subarray(0, split).toString("latin1");
  const lines = head.split("\r\n");
  const status = Number((lines[0].match(/HTTP\/\d(?:\.\d)?\s+(\d+)/) || [])[1] || 0);
  const hdrs = {};
  for (const line of lines.slice(1)) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    hdrs[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  let body = buf.subarray(split + 4);
  if ((hdrs["transfer-encoding"] || "").toLowerCase().includes("chunked")) body = dechunk(body);
  const enc = (hdrs["content-encoding"] || "").toLowerCase();
  if (enc === "gzip") body = gunzipSync2(body);
  else if (enc === "deflate") body = inflateSync(body);
  else if (enc === "br") body = brotliDecompressSync(body);
  return { status, body, contentType: hdrs["content-type"] || "" };
}
function dechunk(buf) {
  const parts = [];
  let i = 0;
  while (i < buf.length) {
    const nl = buf.indexOf("\r\n", i);
    if (nl < 0) break;
    const size = parseInt(buf.subarray(i, nl).toString("latin1"), 16);
    if (!size) break;
    parts.push(buf.subarray(nl + 2, nl + 2 + size));
    i = nl + 2 + size + 2;
  }
  return Buffer.concat(parts);
}
async function get(base, path, params, bookID) {
  const withSign = { ...params };
  withSign.sign = sign(withSign);
  const url = base + path + "?" + queryEncode(withSign);
  assertHost(url);
  const res = await qimaoFetch(url, bookID);
  if (res.status !== 200) throw new QimaoError(`\u4E03\u732B\u670D\u52A1\u8FD4\u56DE HTTP ${res.status}`);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new QimaoError("\u4E03\u732B\u8FD4\u56DE\u6570\u636E\u65E0\u6CD5\u89E3\u6790");
  }
}
function strOf(v) {
  if (v === null || v === void 0) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return "";
}
function intOf(v) {
  if (typeof v === "number") return Math.trunc(v);
  const n = parseInt(strOf(v), 10);
  return Number.isFinite(n) ? n : 0;
}
function parseQimaoInput(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/qimao\.com\/shuku\/(\d+)/) || s.match(/wtzw\.com\/article-detail\/(\d+)/);
  if (m) return m[1];
  return null;
}
async function qimaoBook(bookId) {
  const data = await get(
    "https://api-bc.wtzw.com",
    "/api/v4/book/detail",
    { id: bookId, imei_ip: "2937357107", teeny_mode: "0" },
    bookId
  );
  const b = data && data.data && data.data.book;
  if (!b) throw new QimaoError("\u4E66\u7C4D\u4E0D\u5B58\u5728", 404);
  const catalog = await get(
    "https://api-ks.wtzw.com",
    "/api/v1/chapter/chapter-list",
    { chapter_ver: "0", id: bookId },
    bookId
  );
  const lists = catalog && catalog.data && catalog.data.chapter_lists || [];
  if (!lists.length) throw new QimaoError("\u4E66\u7C4D\u4E0D\u5B58\u5728\u6216\u76EE\u5F55\u4E3A\u7A7A", 404);
  const chapters = lists.map((item, i) => ({
    id: strOf(item.id),
    title: strOf(item.title),
    sort: intOf(item.chapter_sort),
    _i: i
  }));
  chapters.sort((a, b2) => a.sort !== b2.sort ? a.sort - b2.sort : a._i - b2._i);
  if (!chapters.length) throw new QimaoError("\u4E66\u7C4D\u4E0D\u5B58\u5728\u6216\u76EE\u5F55\u4E3A\u7A7A", 404);
  return {
    platform: "qimao",
    bookId: strOf(b.id) || bookId,
    title: strOf(b.title) || bookId,
    author: strOf(b.author) || "\u4F5A\u540D",
    chapters: chapters.map(({ id, title }) => ({ id, title }))
  };
}
async function qimaoChapters(book, startIdx, endIdx) {
  const data = await get(
    "https://api-bc.wtzw.com",
    "/api/v1/book/download",
    { id: book.bookId, source: "1", type: "2", is_vip: "1" },
    book.bookId
  );
  const link = strOf(data && data.data && data.data.link);
  if (!link) throw new QimaoError("\u4E03\u732B\u4E0B\u8F7D\u5730\u5740\u4E3A\u7A7A");
  assertHost(link);
  const res = await qimaoFetch(link, "");
  if (res.status !== 200) throw new QimaoError(`\u4E03\u732B\u4E0B\u8F7D\u5305\u8FD4\u56DE HTTP ${res.status}`);
  const zipBytes = Buffer.from(await res.arrayBuffer());
  const map = unzipChapters(zipBytes);
  const slice = book.chapters.slice(startIdx, endIdx + 1);
  const out = [];
  for (const ch of slice) {
    const text = map[ch.id];
    if (text === void 0 || !String(text).trim()) {
      throw new QimaoError(`\u7AE0\u8282\u672A\u80FD\u83B7\u53D6\u5168\u6587\uFF1A${ch.title}`);
    }
    out.push({ title: ch.title, text: String(text) });
  }
  return out;
}

// worker/index.js
var COOKIE = "fqm_key";
function json(status, obj, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}
function html(status, body, extra = {}) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}
function digest(value) {
  return createHash4("sha256").update(String(value), "utf8").digest();
}
function safeEqual(a, b) {
  const left = digest(a);
  const right = digest(b);
  return timingSafeEqual(left, right);
}
function configuredKey(env) {
  const key = env && env.API_KEY != null ? String(env.API_KEY) : "";
  return key;
}
function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return "";
}
function presentedKey(request, url) {
  const q = url.searchParams.get("api_key") || url.searchParams.get("api-key") || "";
  if (q) return q;
  const header = request.headers.get("X-API-Key") || "";
  if (header) return header;
  const auth = request.headers.get("Authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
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
  const accept = request.headers.get("Accept") || "";
  const dest = request.headers.get("Sec-Fetch-Dest") || "";
  return dest === "document" || accept.includes("text/html");
}
function cookieHeader(value, request, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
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
  return pageShell("\u9700\u8981 API Key", `
<h1>\u9700\u8981 API Key</h1>
<p>\u6B64\u670D\u52A1\u672A\u516C\u5F00\u3002\u8BF7\u8F93\u5165 API Key \u540E\u7EE7\u7EED\u3002</p>
${message ? `<p class="err">${message}</p>` : ""}
<form method="POST" action="/login">
<label>API Key</label>
<input type="password" name="api_key" autocomplete="current-password" required>
<button type="submit">\u8FDB\u5165</button>
</form>`);
}
function downloadPage() {
  return pageShell("\u4E0B\u8F7D\u5C0F\u8BF4", `
<nav><a href="/download">\u4E0B\u8F7D</a><a href="/docs">\u63A5\u53E3\u8BF4\u660E</a><a href="/logout">\u9000\u51FA</a></nav>
<h1>\u4E0B\u8F7D\u5C0F\u8BF4</h1>
<form method="GET" action="/api/download">
<label>\u5C0F\u8BF4\u94FE\u63A5\u6216\u756A\u8304\u4E66\u7C4D ID</label>
<input name="url" required placeholder="https://fanqienovel.com/page/... \u6216 https://www.qimao.com/shuku/...">
<label>\u8D77\u59CB\u7AE0\uFF08\u53EF\u9009\uFF0C\u4ECE 1 \u5F00\u59CB\uFF09</label>
<input name="start" inputmode="numeric" placeholder="\u9ED8\u8BA4 1">
<label>\u7ED3\u675F\u7AE0\uFF08\u53EF\u9009\uFF0C\u542B\u8BE5\u7AE0\uFF09</label>
<input name="end" inputmode="numeric" placeholder="\u9ED8\u8BA4\u6700\u540E\u4E00\u7AE0">
<button type="submit">\u4E0B\u8F7D TXT</button>
</form>

<h2>\u63A5\u53E3\u6D4B\u8BD5</h2>
<p>\u4F7F\u7528\u4E0A\u9762\u586B\u5199\u7684\u94FE\u63A5\u548C\u7AE0\u8282\u8303\u56F4\uFF0C\u5728\u9875\u9762\u5185\u76F4\u63A5\u8C03\u7528\u63A5\u53E3\u5E76\u67E5\u770B\u7ED3\u679C\uFF0C\u4E0D\u4F1A\u8DF3\u8F6C\u9875\u9762\u3002\u767B\u5F55\u540E\u7684 Cookie \u4F1A\u81EA\u52A8\u5E26\u4E0A\u3002</p>
<p>
<button type="button" id="testCount">\u6D4B\u8BD5\u7AE0\u8282\u603B\u6570\u63A5\u53E3</button>
<button type="button" id="testDownload">\u6D4B\u8BD5\u4E0B\u8F7D\u63A5\u53E3</button>
</p>
<div id="testResult" hidden>
<p id="testStatus"></p>
<p>\u8BF7\u6C42\u5730\u5740\uFF1A<code id="testUrl"></code></p>
<pre id="testBody"></pre>
<p id="testSave" hidden><a id="testSaveLink" download>\u4FDD\u5B58\u8FD4\u56DE\u7684 TXT</a></p>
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
    if (!bookUrl) { urlEl.textContent = ''; show('\u8BF7\u5148\u586B\u5199\u5C0F\u8BF4\u94FE\u63A5', '', 'err'); return; }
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
    show('\u8BF7\u6C42\u4E2D\u2026', '');
    var started = Date.now();
    try {
      var res = await fetch(target, { credentials: 'same-origin', cache: 'no-store' });
      var ms = Date.now() - started;
      var type = res.headers.get('Content-Type') || '';
      var text = await res.text();
      var summary = 'HTTP ' + res.status + ' ' + (res.ok ? '\u6210\u529F' : '\u5931\u8D25') + '\uFF0C\u8017\u65F6 ' + ms + ' ms\uFF0C\u7C7B\u578B ' + type;
      if (kind === 'count' && res.ok) {
        try {
          var data = JSON.parse(text);
          summary += '\uFF0C\u7AE0\u8282\u603B\u6570 ' + data.total;
          text = JSON.stringify(data, null, 2);
        } catch (e) {}
      }
      if (kind === 'download' && res.ok) {
        var bytes = new TextEncoder().encode(text).length;
        summary += '\uFF0C\u5927\u5C0F ' + bytes + ' \u5B57\u8282';
        var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        lastBlobUrl = URL.createObjectURL(blob);
        saveA.href = lastBlobUrl;
        saveA.download = filenameFrom(res.headers.get('Content-Disposition'));
        saveP.hidden = false;
        if (text.length > 4000) {
          text = text.slice(0, 4000) + '\\n\\n\u2026\u2026\uFF08\u5185\u5BB9\u8F83\u957F\uFF0C\u8FD9\u91CC\u53EA\u663E\u793A\u524D 4000 \u4E2A\u5B57\u7B26\uFF0C\u5B8C\u6574\u5185\u5BB9\u8BF7\u70B9\u4E0B\u65B9\u4FDD\u5B58\uFF09';
        }
      } else if (!res.ok) {
        try { text = JSON.stringify(JSON.parse(text), null, 2); } catch (e) {}
      }
      show(summary, text, res.ok ? '' : 'err');
    } catch (err) {
      show('\u8BF7\u6C42\u5931\u8D25\uFF1A' + (err && err.message ? err.message : String(err)), '', 'err');
    }
  }

  document.getElementById('testCount').addEventListener('click', function () { run('count'); });
  document.getElementById('testDownload').addEventListener('click', function () { run('download'); });
})();
<\/script>`);
}
function docsPage() {
  return pageShell("\u63A5\u53E3\u8BF4\u660E", `
<nav><a href="/download">\u4E0B\u8F7D</a><a href="/docs">\u63A5\u53E3\u8BF4\u660E</a><a href="/logout">\u9000\u51FA</a></nav>
<h1>\u63A5\u53E3\u8BF4\u660E</h1>
<p>\u57FA\u5740\uFF1A<code>https://txt.qingyi01.org</code>\u3002\u6240\u6709\u9875\u9762\u548C\u63A5\u53E3\u90FD\u5FC5\u987B\u5E26 API Key\uFF0C\u5426\u5219\u65E0\u6CD5\u8BBF\u95EE\u3002</p>

<h2>\u4E00\u3001\u9274\u6743</h2>
<p>API Key \u653E\u5728\u4E0B\u9762\u4EFB\u610F\u4E00\u5904\u5373\u53EF\uFF1A</p>
<table>
<tr><th>\u65B9\u5F0F</th><th>\u5199\u6CD5</th><th>\u9002\u7528\u573A\u666F</th></tr>
<tr><td>\u67E5\u8BE2\u53C2\u6570</td><td><code>?api_key=&lt;API Key&gt;</code>\uFF0C\u4E5F\u63A5\u53D7 <code>api-key</code></td><td>\u6D4F\u89C8\u5668\u76F4\u63A5\u6253\u5F00\u4E0B\u8F7D\u94FE\u63A5</td></tr>
<tr><td>\u8BF7\u6C42\u5934</td><td><code>X-API-Key: &lt;API Key&gt;</code></td><td>\u7A0B\u5E8F\u8C03\u7528</td></tr>
<tr><td>\u8BF7\u6C42\u5934</td><td><code>Authorization: Bearer &lt;API Key&gt;</code></td><td>\u7A0B\u5E8F\u8C03\u7528</td></tr>
<tr><td>\u767B\u5F55 Cookie</td><td>\u5728\u9996\u9875\u8F93\u5165 API Key\uFF0C\u63D0\u4EA4 <code>POST /login</code></td><td>\u6D4F\u89C8\u5668\u4F7F\u7528\u9875\u9762\uFF0C\u767B\u5F55\u540E 7 \u5929\u5185\u6709\u6548</td></tr>
</table>
<p>\u4E0D\u5E26 API Key \u6216 API Key \u9519\u8BEF\u65F6\uFF1A\u7528\u6D4F\u89C8\u5668\u6253\u5F00\u9875\u9762\u53EA\u4F1A\u770B\u5230 API Key \u8F93\u5165\u9875\uFF1B\u8C03\u7528\u63A5\u53E3\u8FD4\u56DE HTTP 401\uFF0C\u5185\u5BB9\u4E3A <code>{"code":401,"message":"api key required"}</code>\u3002\u6253\u5F00 <code>/logout</code> \u4F1A\u6E05\u9664\u767B\u5F55 Cookie\u3002</p>

<h2>\u4E8C\u3001\u4E0B\u8F7D\u63A5\u53E3</h2>
<pre>GET /api/download</pre>
<table>
<tr><th>\u53C2\u6570</th><th>\u5FC5\u586B</th><th>\u9ED8\u8BA4\u503C</th><th>\u8BF4\u660E</th></tr>
<tr><td><code>url</code></td><td>\u662F</td><td>\u65E0</td><td>\u5C0F\u8BF4\u94FE\u63A5\uFF0C\u4E5F\u53EF\u7528\u522B\u540D <code>book_url</code>\u3002\u4E0D\u4F20\u6216\u4E3A\u7A7A\u65F6\u8FD4\u56DE 400 <code>url required</code>\u3002<br>
\u652F\u6301\u7684\u94FE\u63A5\uFF1A<br>
\u756A\u8304\uFF1A<code>https://fanqienovel.com/page/&lt;\u4E66\u7C4DID&gt;</code>\uFF0C\u4EE5\u53CA <code>changdunovel.com</code>\u3001<code>fqnovel.com</code> \u7684\u5206\u4EAB\u94FE\u63A5\uFF0C\u4E5F\u53EF\u4EE5\u76F4\u63A5\u586B\u756A\u8304\u7684\u6570\u5B57\u4E66\u7C4D ID\u3002<br>
\u4E03\u732B\uFF1A<code>https://www.qimao.com/shuku/&lt;\u4E66\u7C4DID&gt;</code>\u3002</td></tr>
<tr><td><code>start</code></td><td>\u5426</td><td>1</td><td>\u8D77\u59CB\u7AE0\uFF0C\u4ECE 1 \u5F00\u59CB\u8BA1\u6570\uFF0C\u5305\u542B\u8BE5\u7AE0\u3002\u4E0D\u4F20\u6216\u7559\u7A7A\u65F6\u4ECE\u7B2C 1 \u7AE0\u5F00\u59CB\uFF1B\u4F20\u4E86\u5C31\u4ECE\u6307\u5B9A\u7AE0\u8282\u5F00\u59CB\u3002\u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF0C\u5426\u5219\u8FD4\u56DE 400 <code>invalid start</code>\u3002</td></tr>
<tr><td><code>end</code></td><td>\u5426</td><td>\u6700\u540E\u4E00\u7AE0</td><td>\u7ED3\u675F\u7AE0\uFF0C\u4ECE 1 \u5F00\u59CB\u8BA1\u6570\uFF0C\u5305\u542B\u8BE5\u7AE0\u3002\u4E0D\u4F20\u6216\u7559\u7A7A\u65F6\u4E00\u76F4\u4E0B\u8F7D\u5230\u6700\u540E\u4E00\u7AE0\uFF1B\u4F20\u4E86\u5C31\u4E0B\u8F7D\u5230\u6307\u5B9A\u7AE0\u8282\u4E3A\u6B62\u3002\u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF0C\u5426\u5219\u8FD4\u56DE 400 <code>invalid end</code>\u3002</td></tr>
<tr><td><code>api_key</code></td><td>\u662F</td><td>\u65E0</td><td>API Key\u3002\u4E5F\u53EF\u4EE5\u6539\u7528\u4E0A\u9762\u7684\u8BF7\u6C42\u5934\u6216\u767B\u5F55 Cookie \u4F20\u9012\u3002</td></tr>
</table>

<h2>\u4E09\u3001start \u548C end \u7684\u7EC4\u5408</h2>
<table>
<tr><th>start</th><th>end</th><th>\u4E0B\u8F7D\u8303\u56F4</th></tr>
<tr><td>\u4E0D\u4F20</td><td>\u4E0D\u4F20</td><td>\u5168\u4E66\uFF0C\u4ECE\u7B2C 1 \u7AE0\u5230\u6700\u540E\u4E00\u7AE0</td></tr>
<tr><td>\u4E0D\u4F20</td><td>\u4F20\uFF0C\u4F8B\u5982 <code>end=10</code></td><td>\u7B2C 1 \u7AE0\u5230\u7B2C 10 \u7AE0</td></tr>
<tr><td>\u4F20\uFF0C\u4F8B\u5982 <code>start=5</code></td><td>\u4E0D\u4F20</td><td>\u7B2C 5 \u7AE0\u5230\u6700\u540E\u4E00\u7AE0</td></tr>
<tr><td>\u4F20\uFF0C\u4F8B\u5982 <code>start=5</code></td><td>\u4F20\uFF0C\u4F8B\u5982 <code>end=10</code></td><td>\u7B2C 5 \u7AE0\u5230\u7B2C 10 \u7AE0\uFF0C\u4E24\u7AE0\u90FD\u5305\u542B</td></tr>
<tr><td>\u4F20\uFF0C\u4F8B\u5982 <code>start=3</code></td><td>\u4F20\u76F8\u540C\u503C <code>end=3</code></td><td>\u53EA\u4E0B\u8F7D\u7B2C 3 \u7AE0</td></tr>
</table>
<p>\u7AE0\u8282\u5E8F\u53F7\u6309\u76EE\u5F55\u987A\u5E8F\u4ECE 1 \u5F00\u59CB\u3002<code>end</code> \u5C0F\u4E8E <code>start</code> \u65F6\u8FD4\u56DE 400\uFF1B<code>start</code> \u6216 <code>end</code> \u5927\u4E8E\u603B\u7AE0\u6570\u65F6\u8FD4\u56DE 416\uFF0C\u5E76\u5728\u8FD4\u56DE\u5185\u5BB9\u91CC\u7ED9\u51FA <code>total</code>\uFF08\u603B\u7AE0\u6570\uFF09\u3002</p>

<h2>\u56DB\u3001\u8FD4\u56DE\u7ED3\u679C</h2>
<p>\u6210\u529F\u65F6\u8FD4\u56DE HTTP 200\uFF0C\u7C7B\u578B\u4E3A <code>text/plain; charset=utf-8</code>\uFF0C\u4EE5 TXT \u9644\u4EF6\u4E0B\u8F7D\uFF0C\u6587\u4EF6\u540D\u683C\u5F0F\u4E3A <code>\u4E66\u540D \u4F5C\u8005 [\u4E66\u7C4DID].txt</code>\u3002\u6587\u4EF6\u5F00\u5934\u662F\u6807\u9898\u548C\u4F5C\u8005\uFF0C\u4E4B\u540E\u4F9D\u6B21\u662F\u5404\u7AE0\u7684\u7AE0\u8282\u6807\u9898\u548C\u6B63\u6587\u3002</p>
<p>\u5982\u679C\u67D0\u4E00\u7AE0\u62FF\u4E0D\u5230\u5B8C\u6574\u6B63\u6587\uFF0C\u6574\u4E2A\u8BF7\u6C42\u4F1A\u5931\u8D25\u5E76\u8FD4\u56DE 502\uFF0C\u4E0D\u4F1A\u628A\u8BD5\u8BFB\u7247\u6BB5\u5F53\u4F5C\u6210\u529F\u7ED3\u679C\u8FD4\u56DE\u3002</p>

<h2>\u4E94\u3001\u793A\u4F8B</h2>
<pre># \u4E0B\u8F7D\u5168\u4E66\uFF08start\u3001end \u90FD\u4E0D\u4F20\uFF09
curl -L -o book.txt -H "X-API-Key: &lt;API Key&gt;"   "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728"

# \u53EA\u4E0B\u8F7D\u7B2C 62 \u7AE0
curl -L -o ch62.txt -H "X-API-Key: &lt;API Key&gt;"   "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728&amp;start=62&amp;end=62"

# \u4ECE\u7B2C 60 \u7AE0\u4E0B\u8F7D\u5230\u6700\u540E\u4E00\u7AE0\uFF08\u4E0D\u4F20 end\uFF09
curl -L -o tail.txt -H "X-API-Key: &lt;API Key&gt;"   "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728&amp;start=60"

# \u4E0B\u8F7D\u7B2C 1 \u7AE0\u5230\u7B2C 10 \u7AE0\uFF08\u4E0D\u4F20 start\uFF09\uFF0CAPI Key \u653E\u5728\u67E5\u8BE2\u53C2\u6570\u91CC
curl -L -o head.txt   "https://txt.qingyi01.org/api/download?api_key=&lt;API Key&gt;&amp;url=https://fanqienovel.com/page/7620320781121096728&amp;end=10"

# \u4E03\u732B\uFF1A\u4E0B\u8F7D\u7B2C 700 \u7AE0\u5230\u7B2C 712 \u7AE0
curl -L -o range.txt -H "Authorization: Bearer &lt;API Key&gt;"   "https://txt.qingyi01.org/api/download?book_url=https://www.qimao.com/shuku/1784901&amp;start=700&amp;end=712"</pre>

<h2>\u516D\u3001\u9519\u8BEF\u7801</h2>
<table>
<tr><th>HTTP</th><th>\u8FD4\u56DE\u5185\u5BB9</th><th>\u542B\u4E49</th></tr>
<tr><td>400</td><td><code>url required</code></td><td>\u6CA1\u6709\u4F20 <code>url</code></td></tr>
<tr><td>400</td><td><code>unsupported url</code></td><td>\u94FE\u63A5\u4E0D\u662F\u652F\u6301\u7684\u756A\u8304\u6216\u4E03\u732B\u94FE\u63A5</td></tr>
<tr><td>400</td><td><code>invalid start</code> / <code>invalid end</code></td><td><code>start</code> \u6216 <code>end</code> \u4E0D\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570</td></tr>
<tr><td>400</td><td><code>end must be greater than or equal to start</code></td><td><code>end</code> \u5C0F\u4E8E <code>start</code></td></tr>
<tr><td>401</td><td><code>api key required</code></td><td>\u6CA1\u6709\u63D0\u4F9B API Key\uFF0C\u6216 API Key \u9519\u8BEF</td></tr>
<tr><td>404</td><td>\u4E66\u7C4D\u4E0D\u5B58\u5728</td><td>\u627E\u4E0D\u5230\u8FD9\u672C\u4E66</td></tr>
<tr><td>416</td><td><code>range beyond last chapter</code>\uFF0C\u9644\u5E26 <code>total</code></td><td><code>start</code> \u6216 <code>end</code> \u8D85\u8FC7\u6700\u540E\u4E00\u7AE0</td></tr>
<tr><td>502</td><td>\u4E0A\u6E38\u5931\u8D25\u8BF4\u660E</td><td>\u83B7\u53D6\u76EE\u5F55\u3001\u6B63\u6587\u6216\u89E3\u5BC6\u5931\u8D25\uFF0C\u6216\u67D0\u4E00\u7AE0\u62FF\u4E0D\u5230\u5B8C\u6574\u6B63\u6587</td></tr>
</table>

<h2>\u4E03\u3001\u7AE0\u8282\u603B\u6570\u63A5\u53E3</h2>
<pre>GET /api/chapters</pre>
<p>\u8FD4\u56DE\u8BE5\u94FE\u63A5\u5C0F\u8BF4\u7684\u7AE0\u8282\u603B\u6570\u3002\u4E5F\u53EF\u4EE5\u7528\u8DEF\u5F84 <code>/api/chapter-count</code>\uFF0C\u4E24\u8005\u5B8C\u5168\u76F8\u540C\u3002</p>
<table>
<tr><th>\u53C2\u6570</th><th>\u5FC5\u586B</th><th>\u9ED8\u8BA4\u503C</th><th>\u8BF4\u660E</th></tr>
<tr><td><code>url</code></td><td>\u662F</td><td>\u65E0</td><td>\u5C0F\u8BF4\u94FE\u63A5\uFF0C\u4E5F\u53EF\u7528\u522B\u540D <code>book_url</code>\u3002\u652F\u6301\u7684\u94FE\u63A5\u4E0E\u4E0B\u8F7D\u63A5\u53E3\u76F8\u540C\u3002\u4E0D\u4F20\u6216\u4E3A\u7A7A\u65F6\u8FD4\u56DE 400 <code>url required</code>\u3002</td></tr>
<tr><td><code>api_key</code></td><td>\u662F</td><td>\u65E0</td><td>API Key\u3002\u4E5F\u53EF\u4EE5\u6539\u7528\u8BF7\u6C42\u5934\u6216\u767B\u5F55 Cookie \u4F20\u9012\u3002</td></tr>
</table>
<p>\u8BA1\u6570\u6807\u51C6\u548C\u4E0B\u8F7D\u63A5\u53E3\u4E00\u81F4\uFF1A\u4E24\u4E2A\u63A5\u53E3\u8BFB\u53D6\u540C\u4E00\u4EFD\u76EE\u5F55\uFF0C\u6309\u540C\u6837\u7684\u987A\u5E8F\u7F16\u53F7\uFF0C\u7AE0\u8282\u5E8F\u53F7\u4ECE 1 \u5F00\u59CB\u3002\u56E0\u6B64\u8FD9\u91CC\u8FD4\u56DE\u7684 <code>total</code>\uFF0C\u5C31\u662F\u4E0B\u8F7D\u63A5\u53E3\u91CC <code>start</code> \u548C <code>end</code> \u80FD\u53D6\u5230\u7684\u6700\u5927\u7AE0\u8282\u53F7\u3002\u4E0B\u8F7D\u63A5\u53E3\u5728\u7AE0\u8282\u8D85\u51FA\u8303\u56F4\u65F6\u8FD4\u56DE\u7684 416 \u91CC\u9644\u5E26\u7684 <code>total</code>\uFF0C\u4E5F\u662F\u540C\u4E00\u4E2A\u6570\u3002</p>
<p>\u6210\u529F\u65F6\u8FD4\u56DE HTTP 200\uFF0C\u7C7B\u578B\u4E3A <code>application/json</code>\uFF1A</p>
<pre>{
  "code": 0,
  "platform": "fanqie",
  "book_id": "7620320781121096728",
  "title": "\u8F6C\u751F\u7EA2\u9F99\u7684\u6211\u80FD\u529B\u6CA1\u6709\u4E0A\u9650\uFF01",
  "author": "\u767D\u53D1\u7684\u7CBE\u7075",
  "total": 66
}</pre>
<table>
<tr><th>\u5B57\u6BB5</th><th>\u8BF4\u660E</th></tr>
<tr><td><code>code</code></td><td>\u6210\u529F\u65F6\u4E3A 0</td></tr>
<tr><td><code>platform</code></td><td>\u4E66\u6E90\uFF1A<code>fanqie</code> \u4E3A\u756A\u8304\uFF0C<code>qimao</code> \u4E3A\u4E03\u732B</td></tr>
<tr><td><code>book_id</code></td><td>\u4E66\u7C4D ID</td></tr>
<tr><td><code>title</code></td><td>\u4E66\u540D</td></tr>
<tr><td><code>author</code></td><td>\u4F5C\u8005</td></tr>
<tr><td><code>total</code></td><td>\u7AE0\u8282\u603B\u6570</td></tr>
</table>
<pre># \u67E5\u8BE2\u7AE0\u8282\u603B\u6570
curl -H "X-API-Key: &lt;API Key&gt;"   "https://txt.qingyi01.org/api/chapters?url=https://fanqienovel.com/page/7620320781121096728"</pre>
<p>\u9519\u8BEF\u7801\u4E0E\u4E0B\u8F7D\u63A5\u53E3\u76F8\u540C\uFF1A401 \u8868\u793A\u6CA1\u6709\u63D0\u4F9B API Key \u6216 API Key \u9519\u8BEF\uFF1B400 \u8868\u793A\u6CA1\u6709\u4F20 <code>url</code> \u6216\u94FE\u63A5\u4E0D\u652F\u6301\uFF1B404 \u8868\u793A\u627E\u4E0D\u5230\u8FD9\u672C\u4E66\uFF1B502 \u8868\u793A\u83B7\u53D6\u76EE\u5F55\u5931\u8D25\u3002</p>

<h2>\u516B\u3001\u9875\u9762</h2>
<p>\u767B\u5F55\u540E\u53EF\u4EE5\u6253\u5F00\uFF1A</p>
<ul>
<li><code>/download</code>\uFF1A\u586B\u5199\u5C0F\u8BF4\u94FE\u63A5\u548C\u53EF\u9009\u7684\u8D77\u59CB\u7AE0\u3001\u7ED3\u675F\u7AE0\uFF0C\u4E0B\u8F7D TXT\u3002\u8D77\u59CB\u7AE0\u7559\u7A7A\u65F6\u4E3A 1\uFF0C\u7ED3\u675F\u7AE0\u7559\u7A7A\u65F6\u4E3A\u6700\u540E\u4E00\u7AE0\u3002</li>
<li><code>/download</code> \u9875\u9762\u4E0B\u65B9\u7684\u300C\u63A5\u53E3\u6D4B\u8BD5\u300D\uFF1A\u7528\u9875\u9762\u4E0A\u586B\u5199\u7684\u94FE\u63A5\u548C\u7AE0\u8282\u8303\u56F4\uFF0C\u76F4\u63A5\u6D4B\u8BD5\u7AE0\u8282\u603B\u6570\u63A5\u53E3\u548C\u4E0B\u8F7D\u63A5\u53E3\uFF0C\u9875\u9762\u4F1A\u663E\u793A HTTP \u72B6\u6001\u7801\u3001\u8017\u65F6\u548C\u8FD4\u56DE\u5185\u5BB9\uFF1B\u4E0B\u8F7D\u6210\u529F\u65F6\u53EF\u4EE5\u4FDD\u5B58\u8FD4\u56DE\u7684 TXT\u3002</li>
<li><code>/docs</code>\uFF1A\u672C\u9875\u3002</li>
</ul>`);
}
function parseBound(raw, name) {
  if (raw == null || String(raw).trim() === "") return { ok: true, value: null };
  const s = String(raw).trim();
  if (!/^\d+$/.test(s)) return { ok: false, message: `invalid ${name}` };
  const n = Number(s);
  if (!Number.isInteger(n) || n < 1) return { ok: false, message: `invalid ${name}` };
  return { ok: true, value: n };
}
function contentDisposition(filename) {
  const fallback = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
function buildTxt(book, chapters) {
  let sb = "";
  sb += "\u6807\u9898: " + book.title + "\n";
  sb += "\u4F5C\u8005: " + book.author + "\n\n";
  for (const ch of chapters) {
    sb += ch.title + "\n\n";
    sb += ch.text.replace(/\r\n/g, "\n").trim() + "\n\n";
  }
  return sb;
}
async function resolveBook(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input) throw Object.assign(new Error("url required"), { status: 400 });
  const qid = parseQimaoInput(input);
  if (qid) return qimaoBook(qid);
  const fanqie = parseFanqieInput(input);
  if (fanqie) {
    const id = fanqie.kind === "id" ? fanqie.id : await resolveFanqieId(input);
    if (!id) throw new FanqieError("\u4E66\u7C4D\u4E0D\u5B58\u5728", 404);
    return fanqieBook(id);
  }
  if (/^\d+$/.test(input)) {
    if (input.length >= 10) return fanqieBook(input);
    return qimaoBook(input);
  }
  throw Object.assign(new Error("unsupported url"), { status: 400 });
}
async function handleDownload(url) {
  const rawUrl = url.searchParams.get("url") || url.searchParams.get("book_url") || "";
  if (!rawUrl.trim()) return json(400, { code: 400, message: "url required" });
  const startP = parseBound(url.searchParams.get("start"), "start");
  const endP = parseBound(url.searchParams.get("end"), "end");
  if (!startP.ok) return json(400, { code: 400, message: startP.message });
  if (!endP.ok) return json(400, { code: 400, message: endP.message });
  let book;
  try {
    book = await resolveBook(rawUrl);
  } catch (err) {
    const status = err.status || (err instanceof FanqieError || err instanceof QimaoError ? err.status : 502);
    const code = status === 404 ? 404 : status === 400 ? 400 : 502;
    return json(code, { code, message: err.message || "upstream failure" });
  }
  const total = book.chapters.length;
  const start = startP.value == null ? 1 : startP.value;
  const end = endP.value == null ? total : endP.value;
  if (end < start) return json(400, { code: 400, message: "end must be greater than or equal to start" });
  if (start > total || end > total) return json(416, { code: 416, message: "range beyond last chapter", total });
  let chapters;
  try {
    if (book.platform === "qimao") chapters = await qimaoChapters(book, start - 1, end - 1);
    else chapters = await fanqieChapters(book.bookId, book.chapters.slice(start - 1, end));
  } catch (err) {
    return json(502, { code: 502, message: err.message || "upstream failure" });
  }
  if (!chapters.length || chapters.length !== end - start + 1) {
    return json(502, { code: 502, message: "chapter range incomplete" });
  }
  const filename = `${safeFilename(book.title)} ${safeFilename(book.author)} [${safeFilename(book.bookId)}].txt`;
  return new Response(buildTxt(book, chapters), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": contentDisposition(filename),
      "Cache-Control": "no-store"
    }
  });
}
async function handleChapterCount(url) {
  const rawUrl = url.searchParams.get("url") || url.searchParams.get("book_url") || "";
  if (!rawUrl.trim()) return json(400, { code: 400, message: "url required" });
  let book;
  try {
    book = await resolveBook(rawUrl);
  } catch (err) {
    const status = err.status || (err instanceof FanqieError || err instanceof QimaoError ? err.status : 502);
    const code = status === 404 ? 404 : status === 400 ? 400 : 502;
    return json(code, { code, message: err.message || "upstream failure" });
  }
  return json(200, {
    code: 0,
    platform: book.platform,
    book_id: String(book.bookId),
    title: book.title,
    author: book.author,
    total: book.chapters.length
  });
}
async function readLoginKey(request) {
  const type = request.headers.get("Content-Type") || "";
  const text = await request.text();
  if (type.includes("application/json")) {
    try {
      const obj = JSON.parse(text || "{}");
      return String(obj.api_key || obj["api-key"] || "");
    } catch {
      return "";
    }
  }
  const params = new URLSearchParams(text);
  return params.get("api_key") || params.get("api-key") || "";
}
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === "/logout") {
      return new Response(null, {
        status: 302,
        headers: { Location: "/", "Set-Cookie": cookieHeader("", request, 0), "Cache-Control": "no-store" }
      });
    }
    if (path === "/login" && request.method === "POST") {
      const expected = configuredKey(env);
      const got = await readLoginKey(request);
      if (!expected || !got || !safeEqual(got, expected)) {
        if (wantsHtml(request) || (request.headers.get("Content-Type") || "").includes("application/x-www-form-urlencoded")) {
          return html(401, loginPage("API Key \u4E0D\u6B63\u786E"));
        }
        return json(401, { code: 401, message: "api key required" });
      }
      return new Response(null, {
        status: 302,
        headers: { Location: "/download", "Set-Cookie": cookieHeader(expected, request, 60 * 60 * 24 * 7), "Cache-Control": "no-store" }
      });
    }
    const ok = authorized(request, url, env);
    if (!ok) {
      if (request.method === "GET" && (path === "/" || wantsHtml(request))) {
        return html(401, loginPage(""));
      }
      return json(401, { code: 401, message: "api key required" });
    }
    try {
      if (request.method === "GET" && (path === "/" || path === "/download")) return html(200, downloadPage());
      if (request.method === "GET" && path === "/docs") return html(200, docsPage());
      if (request.method === "GET" && path === "/api/download") return await handleDownload(url);
      if (request.method === "GET" && (path === "/api/chapters" || path === "/api/chapter-count")) return await handleChapterCount(url);
      return json(404, { code: 404, message: "not found" });
    } catch (err) {
      console.error(JSON.stringify({ message: "request failed", error: err && err.message ? err.message : String(err) }));
      return json(502, { code: 502, message: "upstream failure" });
    }
  }
};
export {
  index_default as default
};
