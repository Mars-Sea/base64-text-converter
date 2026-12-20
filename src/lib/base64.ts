// Pure client-side Base64 encode/decode engine
// Supports UTF-8 text, arbitrary binary Uint8Array, RFC 4648 URL-safe alphabet,
// optional padding omission, Data URL prefixes, and strict UTF-8 validation.

export type Base64ErrorCode =
  | 'INVALID_CHARS'
  | 'INVALID_LENGTH'
  | 'INVALID_PADDING'
  | 'INVALID_UTF8'

export class Base64Error extends Error {
  readonly code: Base64ErrorCode
  readonly bytes?: Uint8Array
  readonly mimeType?: string | null

  constructor(
    code: Base64ErrorCode,
    message: string,
    options?: { bytes?: Uint8Array; mimeType?: string | null }
  ) {
    super(message)
    this.name = 'Base64Error'
    this.code = code
    this.bytes = options?.bytes
    this.mimeType = options?.mimeType
  }
}

export interface Base64EncodeOptions {
  urlSafe?: boolean
  noPadding?: boolean
}

export interface Base64BytesResult {
  bytes: Uint8Array
  mimeType: string | null
}

export interface Base64DecodeTextResult extends Base64BytesResult {
  text: string
}

export interface TextMetrics {
  chars: number
  lines: number
  bytes: number
}

const textEncoder = new TextEncoder()
const strictUtf8Decoder = new TextDecoder('utf-8', { fatal: true })
const DATA_URL_RE = /^data:([^;,]+)?(?:;[^;,]*)*;base64,([\s\S]*)$/i

/**
 * Strip optional `data:<mime>;base64,` prefix if present.
 */
export function stripDataUrlPrefix(input: string): {
  payload: string
  mimeType: string | null
} {
  const trimmed = input.trim()
  const match = DATA_URL_RE.exec(trimmed)
  if (!match) {
    return { payload: trimmed, mimeType: null }
  }
  return {
    mimeType: match[1] ? match[1].trim().toLowerCase() : 'application/octet-stream',
    payload: match[2] ?? '',
  }
}

/**
 * Normalize a Base64 (standard or URL-safe) string into strictly valid padded standard Base64.
 */
export function normalizeBase64(input: string): string {
  const { payload } = stripDataUrlPrefix(input)
  const compact = payload.replace(/\s+/g, '')
  if (compact === '') return ''

  const standard = compact.replace(/-/g, '+').replace(/_/g, '/')

  // Only Base64 alphabet characters followed by at most two trailing '=' are allowed
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(standard)) {
    if (standard.includes('=')) {
      throw new Base64Error('INVALID_PADDING', 'Misplaced or excessive Base64 padding')
    }
    throw new Base64Error('INVALID_CHARS', 'Invalid Base64 characters detected')
  }

  const unpadded = standard.replace(/=+$/, '')
  if (unpadded.length === 0) {
    throw new Base64Error('INVALID_PADDING', 'Base64 string contains only padding characters')
  }

  // A valid Base64 quantum is 2, 3, or 4 chars; remainder 1 is mathematically impossible
  if (unpadded.length % 4 === 1) {
    throw new Base64Error('INVALID_LENGTH', 'Invalid Base64 length')
  }

  const hasExplicitPadding = standard.length !== unpadded.length
  if (hasExplicitPadding) {
    if (standard.length % 4 !== 0) {
      throw new Base64Error('INVALID_PADDING', 'Incorrect Base64 padding length')
    }
    return standard
  }

  const padLen = (4 - (unpadded.length % 4)) % 4
  return unpadded + '='.repeat(padLen)
}

/**
 * Encode raw bytes to Base64 with chunking to avoid call stack limits on large buffers.
 */
export function bytesToBase64(
  bytes: Uint8Array,
  options: Base64EncodeOptions = {}
): string {
  const chunkSize = 0x8000 // 32 KiB per chunk
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    chunks.push(String.fromCharCode(...chunk))
  }

  let output = btoa(chunks.join(''))
  if (options.urlSafe) {
    output = output.replace(/\+/g, '-').replace(/\//g, '_')
  }
  if (options.noPadding) {
    output = output.replace(/=+$/, '')
  }
  return output
}

/**
 * Decode a standard, URL-safe, unpadded, or Data URL Base64 string into raw bytes.
 */
export function base64ToBytes(input: string): Base64BytesResult {
  const { payload, mimeType } = stripDataUrlPrefix(input)
  const normalized = normalizeBase64(payload)
  if (normalized === '') {
    return { bytes: new Uint8Array(0), mimeType }
  }

  const binary = atob(normalized)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return { bytes, mimeType }
}

/**
 * Encode UTF-8 text to Base64.
 */
export function encodeTextToBase64(
  text: string,
  options: Base64EncodeOptions = {}
): string {
  if (text === '') return ''
  return bytesToBase64(textEncoder.encode(text), options)
}

/**
 * Decode Base64 strictly as UTF-8 text.
 * Throws `Base64Error('INVALID_UTF8', ..., { bytes, mimeType })` if the decoded bytes are binary / non-UTF-8.
 */
export function decodeBase64(input: string): Base64DecodeTextResult {
  const { bytes, mimeType } = base64ToBytes(input)
  try {
    const text = strictUtf8Decoder.decode(bytes)
    return { text, bytes, mimeType }
  } catch {
    throw new Base64Error(
      'INVALID_UTF8',
      'Decoded bytes are not valid UTF-8 text',
      { bytes, mimeType }
    )
  }
}

/**
 * Convenience helper returning only the decoded UTF-8 string.
 */
export function decodeBase64ToText(input: string): string {
  return decodeBase64(input).text
}

/**
 * Compute character, line, and UTF-8 byte metrics for a string.
 */
export function getTextMetrics(value: string): TextMetrics {
  const chars = value.length
  const lines = value === '' ? 0 : value.split('\n').length
  const bytes = textEncoder.encode(value).length
  return { chars, lines, bytes }
}

/**
 * Format byte count into a human-readable compact string.
 */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Best-effort file extension from MIME type for binary downloads.
 */
export function extensionFromMime(mimeType: string | null | undefined): string {
  if (!mimeType) return 'bin'
  const map: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'image/x-icon': 'ico',
    'application/pdf': 'pdf',
    'application/json': 'json',
    'application/zip': 'zip',
    'application/gzip': 'gz',
    'text/plain': 'txt',
    'text/html': 'html',
    'text/css': 'css',
    'text/csv': 'csv',
    'audio/mpeg': 'mp3',
    'video/mp4': 'mp4',
  }
  return map[mimeType.toLowerCase()] ?? 'bin'
}
