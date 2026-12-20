import { describe, expect, it } from 'vitest'
import {
  Base64Error,
  base64ToBytes,
  bytesToBase64,
  decodeBase64,
  decodeBase64ToText,
  encodeTextToBase64,
  extensionFromMime,
  formatByteSize,
  getTextMetrics,
  normalizeBase64,
  stripDataUrlPrefix,
} from './base64'

describe('base64 utilities', () => {
  describe('standard text encode / decode', () => {
    it('handles empty strings', () => {
      expect(encodeTextToBase64('')).toBe('')
      expect(decodeBase64ToText('')).toBe('')
    })

    it('encodes and decodes ASCII text', () => {
      expect(encodeTextToBase64('Hello, World!')).toBe('SGVsbG8sIFdvcmxkIQ==')
      expect(decodeBase64ToText('SGVsbG8sIFdvcmxkIQ==')).toBe('Hello, World!')
    })

    it('encodes whitespace-only strings faithfully', () => {
      expect(encodeTextToBase64('   \n\t')).toBe('ICAgCgk=')
      expect(decodeBase64ToText('ICAgCgk=')).toBe('   \n\t')
    })

    it('encodes and decodes CJK, Korean, Japanese, and Emoji', () => {
      const sample = '你好世界 🌍 こんにちは 안녕하세요 🚀✨'
      const encoded = encodeTextToBase64(sample)
      expect(decodeBase64ToText(encoded)).toBe(sample)
    })

    it('handles large buffers (> 64KB) without stack overflow', () => {
      const large = 'A'.repeat(100_000)
      const encoded = encodeTextToBase64(large)
      expect(decodeBase64ToText(encoded)).toBe(large)
    })
  })

  describe('URL-safe & no-padding options', () => {
    it('encodes with urlSafe and noPadding options', () => {
      // Bytes 0xfb, 0xff, 0xfe -> standard "+//+", url-safe "-__-"
      const bytes = new Uint8Array([0xfb, 0xff, 0xfe, 0x01])
      expect(bytesToBase64(bytes)).toBe('+//+AQ==')
      expect(bytesToBase64(bytes, { urlSafe: true })).toBe('-__-AQ==')
      expect(bytesToBase64(bytes, { noPadding: true })).toBe('+//+AQ')
      expect(bytesToBase64(bytes, { urlSafe: true, noPadding: true })).toBe('-__-AQ')
    })

    it('decodes URL-safe and unpadded strings (e.g. JWT segments)', () => {
      const json = '{"sub":"1234567890","name":"中文测试","admin":true}'
      const jwtPayload = encodeTextToBase64(json, { urlSafe: true, noPadding: true })
      expect(jwtPayload).not.toContain('+')
      expect(jwtPayload).not.toContain('/')
      expect(jwtPayload).not.toContain('=')
      expect(decodeBase64ToText(jwtPayload)).toBe(json)
    })

    it('ignores whitespace and line breaks during decode', () => {
      expect(decodeBase64ToText('  SGVs\nbG8s\r\n IFdv\tcmxkIQ==  ')).toBe('Hello, World!')
    })
  })

  describe('Data URL prefix handling', () => {
    it('strips data URL prefix and extracts mime type', () => {
      const res = stripDataUrlPrefix('data:text/plain;charset=utf-8;base64,SGVsbG8=')
      expect(res).toEqual({ mimeType: 'text/plain', payload: 'SGVsbG8=' })
      expect(decodeBase64('data:text/plain;base64,SGVsbG8=')).toMatchObject({
        text: 'Hello',
        mimeType: 'text/plain',
      })
    })
  })

  describe('strict validation & binary detection', () => {
    it('rejects invalid characters', () => {
      expect(() => normalizeBase64('SGVsbG8$')).toThrow(Base64Error)
      try {
        normalizeBase64('SGVsbG8$')
      } catch (err) {
        expect(err).toBeInstanceOf(Base64Error)
        expect((err as Base64Error).code).toBe('INVALID_CHARS')
      }
    })

    it('rejects mathematically impossible length (mod 4 === 1)', () => {
      try {
        normalizeBase64('A')
        expect.fail('Expected Base64Error')
      } catch (err) {
        expect(err).toBeInstanceOf(Base64Error)
        expect((err as Base64Error).code).toBe('INVALID_LENGTH')
      }
    })

    it('rejects misplaced or wrong explicit padding', () => {
      for (const bad of ['====', 'SGVs=bG8', 'SGVsbG8==', 'YQ=']) {
        expect(() => normalizeBase64(bad)).toThrow(Base64Error)
      }
    })

    it('detects non-UTF-8 binary payloads instead of silently corrupting text', () => {
      // PNG file header magic bytes (not valid UTF-8)
      const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      const b64 = `data:image/png;base64,${bytesToBase64(pngHeader)}`

      // Raw byte decoding succeeds
      const raw = base64ToBytes(b64)
      expect(raw.bytes).toEqual(pngHeader)
      expect(raw.mimeType).toBe('image/png')

      // Strict UTF-8 text decoding throws INVALID_UTF8 with bytes preserved
      try {
        decodeBase64(b64)
        expect.fail('Expected INVALID_UTF8 error')
      } catch (err) {
        expect(err).toBeInstanceOf(Base64Error)
        const b64Err = err as Base64Error
        expect(b64Err.code).toBe('INVALID_UTF8')
        expect(b64Err.bytes).toEqual(pngHeader)
        expect(b64Err.mimeType).toBe('image/png')
      }
    })
  })

  describe('metrics and formatting helpers', () => {
    it('computes accurate text metrics including multi-byte UTF-8', () => {
      expect(getTextMetrics('')).toEqual({ chars: 0, lines: 0, bytes: 0 })
      expect(getTextMetrics('ab\ncd')).toEqual({ chars: 5, lines: 2, bytes: 5 })
      expect(getTextMetrics('你好')).toEqual({ chars: 2, lines: 1, bytes: 6 })
    })

    it('formats byte sizes and maps mime extensions', () => {
      expect(formatByteSize(512)).toBe('512 B')
      expect(formatByteSize(1536)).toBe('1.5 KB')
      expect(formatByteSize(2 * 1024 * 1024)).toBe('2.00 MB')
      expect(extensionFromMime('image/png')).toBe('png')
      expect(extensionFromMime('application/octet-stream')).toBe('bin')
      expect(extensionFromMime(null)).toBe('bin')
    })
  })
})
