/**
 * Qimao AES-128-CBC decrypt and ZIP unpack. Algorithm copied from server/qimao-crypto.js.
 */
import { createDecipheriv } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const AES_KEY = Buffer.from('32343263636238323330643730396531', 'hex');

export function decrypt(text) {
  let raw;
  try {
    raw = Buffer.from(text, 'base64');
  } catch {
    return text;
  }
  if (raw.length < 16 || (raw.length - 16) % 16 !== 0) return text;
  const iv = raw.subarray(0, 16);
  const cipher = raw.subarray(16);
  if (cipher.length === 0) return text;
  let plain;
  try {
    const decipher = createDecipheriv('aes-128-cbc', AES_KEY, iv);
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
  return plain.toString('utf8');
}

function findEOCD(bytes) {
  if (bytes.length < 22) return -1;
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) return i;
  }
  return -1;
}

function readZip(data) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const eocd = findEOCD(bytes);
  if (eocd < 0) throw new Error('压缩包解析失败（找不到 EOCD）');
  const count = bytes.readUInt16LE(eocd + 10);
  const cdOffset = bytes.readUInt32LE(eocd + 16);
  const entries = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (p + 46 > bytes.length || bytes.readUInt32LE(p) !== 0x02014b50) {
      throw new Error('压缩包解析失败（中央目录条目签名不对）');
    }
    const method = bytes.readUInt16LE(p + 10);
    const compSize = bytes.readUInt32LE(p + 20);
    const nameLen = bytes.readUInt16LE(p + 28);
    const extraLen = bytes.readUInt16LE(p + 30);
    const commentLen = bytes.readUInt16LE(p + 32);
    const localOffset = bytes.readUInt32LE(p + 42);
    const name = bytes.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    if (localOffset + 30 > bytes.length || bytes.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error('压缩包解析失败（本地头签名不对）');
    }
    const lNameLen = bytes.readUInt16LE(localOffset + 26);
    const lExtraLen = bytes.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    const end = start + compSize;
    if (end > bytes.length) throw new Error('压缩包解析失败（条目数据越界）');
    const raw = bytes.subarray(start, end);
    let payload;
    if (method === 0) payload = raw;
    else if (method === 8) payload = inflateRawSync(raw);
    else throw new Error('不支持的压缩方式 ' + method);
    entries.push({ name, data: payload });
  }
  return entries;
}

export function unzipChapters(zipBytes) {
  const map = {};
  for (const entry of readZip(zipBytes)) {
    const chapterID = entry.name.endsWith('.txt') ? entry.name.slice(0, -4) : entry.name;
    map[chapterID] = decrypt(entry.data.toString('utf8'));
  }
  return map;
}
