// encoding.js — Encoding/decoding library

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// ===== UTF-8 =====
export function utf8Encode(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.codePointAt(i);
    if (code > 0xFFFF) i++; // surrogate pair
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) { bytes.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F)); }
    else if (code < 0x10000) { bytes.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F)); }
    else { bytes.push(0xF0 | (code >> 18), 0x80 | ((code >> 12) & 0x3F), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F)); }
  }
  return new Uint8Array(bytes);
}

export function utf8Decode(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length;) {
    let code;
    if (bytes[i] < 0x80) { code = bytes[i]; i++; }
    else if ((bytes[i] & 0xE0) === 0xC0) { code = ((bytes[i] & 0x1F) << 6) | (bytes[i+1] & 0x3F); i += 2; }
    else if ((bytes[i] & 0xF0) === 0xE0) { code = ((bytes[i] & 0x0F) << 12) | ((bytes[i+1] & 0x3F) << 6) | (bytes[i+2] & 0x3F); i += 3; }
    else { code = ((bytes[i] & 0x07) << 18) | ((bytes[i+1] & 0x3F) << 12) | ((bytes[i+2] & 0x3F) << 6) | (bytes[i+3] & 0x3F); i += 4; }
    str += String.fromCodePoint(code);
  }
  return str;
}

// ===== Base64 =====
function base64EncodeBytes(bytes, alphabet) {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i], b1 = bytes[i + 1] ?? 0, b2 = bytes[i + 2] ?? 0;
    result += alphabet[(b0 >> 2)];
    result += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < len ? alphabet[((b1 & 0xF) << 2) | (b2 >> 6)] : '=';
    result += i + 2 < len ? alphabet[b2 & 0x3F] : '=';
  }
  return result;
}

function base64DecodeBytes(str, alphabet) {
  str = str.replace(/=+$/, '');
  const lookup = {};
  for (let i = 0; i < alphabet.length; i++) lookup[alphabet[i]] = i;
  
  const bytes = [];
  for (let i = 0; i < str.length; i += 4) {
    const a = lookup[str[i]] || 0, b = lookup[str[i+1]] || 0;
    const c = lookup[str[i+2]] || 0, d = lookup[str[i+3]] || 0;
    bytes.push((a << 2) | (b >> 4));
    if (i + 2 < str.length) bytes.push(((b & 0xF) << 4) | (c >> 2));
    if (i + 3 < str.length) bytes.push(((c & 3) << 6) | d);
  }
  return new Uint8Array(bytes);
}

export function base64Encode(input) {
  const bytes = typeof input === 'string' ? utf8Encode(input) : input;
  return base64EncodeBytes(bytes, B64);
}

export function base64Decode(str) { return base64DecodeBytes(str, B64); }
export function base64DecodeString(str) { return utf8Decode(base64Decode(str)); }

export function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? utf8Encode(input) : input;
  return base64EncodeBytes(bytes, B64URL).replace(/=+$/, '');
}

export function base64UrlDecode(str) { return base64DecodeBytes(str, B64URL); }

// ===== Hex =====
export function hexEncode(input) {
  const bytes = typeof input === 'string' ? utf8Encode(input) : input;
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function hexDecode(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i += 2) bytes.push(parseInt(str.slice(i, i + 2), 16));
  return new Uint8Array(bytes);
}

// ===== Base32 =====
export function base32Encode(input) {
  const bytes = typeof input === 'string' ? utf8Encode(input) : input;
  let result = '', bits = 0, buffer = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) { bits -= 5; result += B32[(buffer >> bits) & 0x1F]; }
  }
  if (bits > 0) result += B32[(buffer << (5 - bits)) & 0x1F];
  while (result.length % 8) result += '=';
  return result;
}

export function base32Decode(str) {
  str = str.replace(/=+$/, '').toUpperCase();
  const bytes = [];
  let bits = 0, buffer = 0;
  for (const ch of str) {
    const val = B32.indexOf(ch);
    if (val === -1) continue;
    buffer = (buffer << 5) | val;
    bits += 5;
    if (bits >= 8) { bits -= 8; bytes.push((buffer >> bits) & 0xFF); }
  }
  return new Uint8Array(bytes);
}

// ===== Percent Encoding (URL) =====
const UNRESERVED = /^[A-Za-z0-9\-_.~]$/;

export function percentEncode(str) {
  let result = '';
  const bytes = utf8Encode(str);
  for (const b of bytes) {
    const ch = String.fromCharCode(b);
    result += UNRESERVED.test(ch) ? ch : '%' + b.toString(16).toUpperCase().padStart(2, '0');
  }
  return result;
}

export function percentDecode(str) {
  const bytes = [];
  for (let i = 0; i < str.length;) {
    if (str[i] === '%' && i + 2 < str.length) {
      bytes.push(parseInt(str.slice(i + 1, i + 3), 16));
      i += 3;
    } else {
      bytes.push(str.charCodeAt(i));
      i++;
    }
  }
  return utf8Decode(new Uint8Array(bytes));
}
