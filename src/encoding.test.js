import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  utf8Encode, utf8Decode, base64Encode, base64Decode, base64DecodeString,
  base64UrlEncode, base64UrlDecode, hexEncode, hexDecode,
  base32Encode, base32Decode, percentEncode, percentDecode,
} from './encoding.js';

describe('UTF-8', () => {
  it('ASCII', () => {
    const bytes = utf8Encode('hello');
    assert.equal(bytes.length, 5);
    assert.equal(utf8Decode(bytes), 'hello');
  });
  it('multibyte (emoji)', () => {
    const str = '😀';
    const bytes = utf8Encode(str);
    assert.equal(bytes.length, 4);
    assert.equal(utf8Decode(bytes), str);
  });
  it('Chinese characters', () => {
    const str = '你好';
    assert.equal(utf8Decode(utf8Encode(str)), str);
  });
});

describe('Base64', () => {
  it('encodes string', () => { assert.equal(base64Encode('Hello'), 'SGVsbG8='); });
  it('encodes empty', () => { assert.equal(base64Encode(''), ''); });
  it('decodes string', () => { assert.equal(base64DecodeString('SGVsbG8='), 'Hello'); });
  it('roundtrip', () => {
    const str = 'Hello, World! 🌍';
    assert.equal(base64DecodeString(base64Encode(str)), str);
  });
  it('padding', () => {
    assert.equal(base64Encode('a'), 'YQ==');
    assert.equal(base64Encode('ab'), 'YWI=');
    assert.equal(base64Encode('abc'), 'YWJj');
  });
  it('binary data', () => {
    const bytes = new Uint8Array([0, 1, 2, 255]);
    const encoded = base64Encode(bytes);
    const decoded = base64Decode(encoded);
    assert.deepStrictEqual([...decoded], [0, 1, 2, 255]);
  });
});

describe('Base64 URL', () => {
  it('no padding', () => {
    const encoded = base64UrlEncode('Hello');
    assert.ok(!encoded.includes('='));
  });
  it('URL safe chars', () => {
    const data = new Uint8Array([255, 254, 253]);
    const encoded = base64UrlEncode(data);
    assert.ok(!encoded.includes('+'));
    assert.ok(!encoded.includes('/'));
  });
  it('roundtrip', () => {
    const str = 'test data';
    const encoded = base64UrlEncode(str);
    const decoded = base64UrlDecode(encoded);
    assert.equal(utf8Decode(decoded), str);
  });
});

describe('Hex', () => {
  it('encodes', () => { assert.equal(hexEncode('Hi'), '4869'); });
  it('decodes', () => { assert.equal(utf8Decode(hexDecode('4869')), 'Hi'); });
  it('roundtrip binary', () => {
    const bytes = new Uint8Array([0, 127, 255]);
    assert.deepStrictEqual([...hexDecode(hexEncode(bytes))], [0, 127, 255]);
  });
});

describe('Base32', () => {
  it('encodes', () => { assert.equal(base32Encode('hello'), 'NBSWY3DP'); });
  it('decodes', () => { assert.equal(utf8Decode(base32Decode('NBSWY3DP')), 'hello'); });
  it('roundtrip', () => {
    const str = 'test123';
    assert.equal(utf8Decode(base32Decode(base32Encode(str))), str);
  });
});

describe('Percent Encoding', () => {
  it('encodes spaces', () => { assert.equal(percentEncode('hello world'), 'hello%20world'); });
  it('encodes special chars', () => { assert.equal(percentEncode('a+b=c'), 'a%2Bb%3Dc'); });
  it('preserves unreserved', () => { assert.equal(percentEncode('abc-._~'), 'abc-._~'); });
  it('decodes', () => { assert.equal(percentDecode('hello%20world'), 'hello world'); });
  it('roundtrip unicode', () => {
    const str = 'café ☕';
    assert.equal(percentDecode(percentEncode(str)), str);
  });
});
