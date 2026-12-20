import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { CmdButton } from '@/components/CmdButton'
import { LanguageSelector } from '@/components/LanguageSelector'
import { TerminalPanel } from '@/components/terminal-panel'
import {
  Base64Error,
  bytesToBase64,
  decodeBase64,
  encodeTextToBase64,
  extensionFromMime,
  formatByteSize,
  getTextMetrics,
  type Base64EncodeOptions,
} from '@/lib/base64'
import { cn } from '@/lib/utils'
import { useI18nStore, type Translation } from '@/store/i18n-store'
import { useThemeStore } from '@/store/theme-store'
import { toast } from '@/store/toast-store'

const MAX_FILE_SIZE_MB = 10
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

type StatusState =
  | { kind: 'ready' }
  | { kind: 'encoded'; textChars: number; b64Chars: number; ms: string }
  | { kind: 'decoded'; b64Chars: number; textChars: number; ms: string }
  | { kind: 'fileEncoded'; fileName: string; size: string; b64Chars: number; ms: string }
  | { kind: 'binaryDecoded'; size: string; mimeType: string | null; ms: string }
  | { kind: 'encodeError' }
  | { kind: 'decodeError'; code: 'INVALID_CHARS' | 'INVALID_LENGTH' | 'INVALID_PADDING' | 'GENERIC' }

interface LoadedBinaryFile {
  name: string
  bytes: Uint8Array
}

interface DecodedBinaryPayload {
  bytes: Uint8Array
  mimeType: string | null
}

function formatStatus(status: StatusState, t: Translation): {
  tone: 'ready' | 'success' | 'warning' | 'error'
  text: string
} {
  switch (status.kind) {
    case 'ready':
      return { tone: 'ready', text: t.statusReady }
    case 'encoded':
      return { tone: 'success', text: t.statusEncoded(status.textChars, status.b64Chars, status.ms) }
    case 'decoded':
      return { tone: 'success', text: t.statusDecoded(status.b64Chars, status.textChars, status.ms) }
    case 'fileEncoded':
      return {
        tone: 'success',
        text: t.statusFileEncoded(status.fileName, status.size, status.b64Chars, status.ms),
      }
    case 'binaryDecoded':
      return {
        tone: 'warning',
        text: t.statusBinaryDecoded(status.size, status.mimeType, status.ms),
      }
    case 'encodeError':
      return { tone: 'error', text: t.statusEncodeFailed }
    case 'decodeError': {
      const msg =
        status.code === 'INVALID_CHARS'
          ? t.statusInvalidChars
          : status.code === 'INVALID_LENGTH'
            ? t.statusInvalidLength
            : status.code === 'INVALID_PADDING'
              ? t.statusInvalidPadding
              : t.statusDecodeFailed
      return { tone: 'error', text: msg }
    }
  }
}

function triggerBinaryDownload(bytes: Uint8Array, fileName: string, mimeType: string | null) {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  const blob = new Blob([buffer], { type: mimeType ?? 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function HomePage() {
  const [textInput, setTextInput] = useState('')
  const [base64Input, setBase64Input] = useState('')
  const [isLiveConvert, setIsLiveConvert] = useState(true)
  const [urlSafe, setUrlSafe] = useState(false)
  const [noPadding, setNoPadding] = useState(false)
  const [status, setStatus] = useState<StatusState>({ kind: 'ready' })
  const [loadedBinaryFile, setLoadedBinaryFile] = useState<LoadedBinaryFile | null>(null)
  const [decodedBinary, setDecodedBinary] = useState<DecodedBinaryPayload | null>(null)
  const [copiedText, setCopiedText] = useState(false)
  const [copiedBase64, setCopiedBase64] = useState(false)

  const activePanelRef = useRef<'text' | 'base64'>('text')
  const copyTextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyBase64TimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const t = useI18nStore((s) => s.t)
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)

  const encodeOptions = useMemo<Base64EncodeOptions>(
    () => ({ urlSafe, noPadding }),
    [urlSafe, noPadding]
  )

  const textMetrics = useMemo(() => {
    if (loadedBinaryFile) {
      return { chars: 0, lines: 0, bytes: loadedBinaryFile.bytes.byteLength }
    }
    return getTextMetrics(textInput)
  }, [textInput, loadedBinaryFile])

  const base64Metrics = useMemo(() => getTextMetrics(base64Input), [base64Input])

  // Cleanup clipboard feedback timers on unmount
  useEffect(() => {
    return () => {
      if (copyTextTimerRef.current) clearTimeout(copyTextTimerRef.current)
      if (copyBase64TimerRef.current) clearTimeout(copyBase64TimerRef.current)
    }
  }, [])

  const runEncodeText = useCallback(
    (value: string, options: Base64EncodeOptions, notifyOnError: boolean) => {
      const start = performance.now()
      try {
        const encoded = encodeTextToBase64(value, options)
        setBase64Input(encoded)
        setDecodedBinary(null)
        setStatus({
          kind: 'encoded',
          textChars: value.length,
          b64Chars: encoded.length,
          ms: (performance.now() - start).toFixed(2),
        })
      } catch {
        setStatus({ kind: 'encodeError' })
        if (notifyOnError) {
          toast({ title: t.encodeFailed, description: t.encodeFailedDesc, variant: 'destructive' })
        }
      }
    },
    [t]
  )

  const runEncodeBinaryFile = useCallback(
    (file: LoadedBinaryFile, options: Base64EncodeOptions) => {
      const start = performance.now()
      try {
        const encoded = bytesToBase64(file.bytes, options)
        setBase64Input(encoded)
        setDecodedBinary(null)
        setStatus({
          kind: 'fileEncoded',
          fileName: file.name,
          size: formatByteSize(file.bytes.byteLength),
          b64Chars: encoded.length,
          ms: (performance.now() - start).toFixed(2),
        })
      } catch {
        setStatus({ kind: 'encodeError' })
        toast({ title: t.encodeFailed, description: t.encodeFailedDesc, variant: 'destructive' })
      }
    },
    [t]
  )

  const runDecodeBase64 = useCallback(
    (value: string, notifyOnError: boolean) => {
      const start = performance.now()
      try {
        const { text } = decodeBase64(value)
        setLoadedBinaryFile(null)
        setDecodedBinary(null)
        setTextInput(text)
        setStatus({
          kind: 'decoded',
          b64Chars: value.length,
          textChars: text.length,
          ms: (performance.now() - start).toFixed(2),
        })
      } catch (err) {
        if (err instanceof Base64Error && err.code === 'INVALID_UTF8' && err.bytes) {
          setLoadedBinaryFile(null)
          setTextInput('')
          setDecodedBinary({ bytes: err.bytes, mimeType: err.mimeType ?? null })
          setStatus({
            kind: 'binaryDecoded',
            size: formatByteSize(err.bytes.byteLength),
            mimeType: err.mimeType ?? null,
            ms: (performance.now() - start).toFixed(2),
          })
          return
        }

        setDecodedBinary(null)
        const code =
          err instanceof Base64Error && err.code !== 'INVALID_UTF8'
            ? err.code
            : 'GENERIC'
        setStatus({ kind: 'decodeError', code })
        if (notifyOnError) {
          toast({ title: t.decodeFailed, description: t.decodeFailedDesc, variant: 'destructive' })
        }
      }
    },
    [t]
  )

  // Plain text changed
  const handleTextChange = useCallback(
    (value: string) => {
      setLoadedBinaryFile(null)
      setDecodedBinary(null)
      setTextInput(value)
      if (!isLiveConvert) {
        setStatus({ kind: 'ready' })
        return
      }
      if (value === '') {
        setBase64Input('')
        setStatus({ kind: 'ready' })
        return
      }
      runEncodeText(value, encodeOptions, false)
    },
    [isLiveConvert, encodeOptions, runEncodeText]
  )

  // Base64 changed
  const handleBase64Change = useCallback(
    (value: string) => {
      setLoadedBinaryFile(null)
      setBase64Input(value)
      if (!isLiveConvert) {
        setDecodedBinary(null)
        setStatus({ kind: 'ready' })
        return
      }
      if (value === '') {
        setTextInput('')
        setDecodedBinary(null)
        setStatus({ kind: 'ready' })
        return
      }
      runDecodeBase64(value, false)
    },
    [isLiveConvert, runDecodeBase64]
  )

  // Manual encode (allows whitespace-only text!)
  const handleManualEncode = useCallback(() => {
    if (loadedBinaryFile) {
      runEncodeBinaryFile(loadedBinaryFile, encodeOptions)
      return
    }
    if (textInput.length === 0) {
      toast({ title: t.emptyInput, description: t.emptyInputDesc, variant: 'destructive' })
      return
    }
    runEncodeText(textInput, encodeOptions, true)
  }, [loadedBinaryFile, textInput, encodeOptions, runEncodeBinaryFile, runEncodeText, t])

  // Manual decode
  const handleManualDecode = useCallback(() => {
    if (base64Input.trim().length === 0) {
      toast({ title: t.emptyInput, description: t.emptyInputDesc, variant: 'destructive' })
      return
    }
    runDecodeBase64(base64Input, true)
  }, [base64Input, runDecodeBase64, t])

  // Toggle encoding options and immediately re-encode if source exists
  const reencodeWithOptions = useCallback(
    (nextOptions: Base64EncodeOptions) => {
      if (loadedBinaryFile) {
        runEncodeBinaryFile(loadedBinaryFile, nextOptions)
      } else if (textInput.length > 0) {
        runEncodeText(textInput, nextOptions, false)
      }
    },
    [loadedBinaryFile, textInput, runEncodeBinaryFile, runEncodeText]
  )

  const toggleUrlSafe = useCallback(() => {
    const next = !urlSafe
    setUrlSafe(next)
    reencodeWithOptions({ urlSafe: next, noPadding })
  }, [urlSafe, noPadding, reencodeWithOptions])

  const toggleNoPadding = useCallback(() => {
    const next = !noPadding
    setNoPadding(next)
    reencodeWithOptions({ urlSafe, noPadding: next })
  }, [urlSafe, noPadding, reencodeWithOptions])

  const toggleLiveConvert = useCallback(() => {
    setIsLiveConvert((prev) => !prev)
  }, [])

  // File upload / drag-and-drop into input panel
  const handleInputFile = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast({
          title: t.fileTooLarge,
          description: t.fileTooLargeDesc(MAX_FILE_SIZE_MB),
          variant: 'destructive',
        })
        return
      }

      try {
        const buffer = await file.arrayBuffer()
        const bytes = new Uint8Array(buffer)
        const strictDecoder = new TextDecoder('utf-8', { fatal: true })
        try {
          const decodedText = strictDecoder.decode(bytes)
          setLoadedBinaryFile(null)
          setDecodedBinary(null)
          setTextInput(decodedText)
          const start = performance.now()
          const encoded = bytesToBase64(bytes, encodeOptions)
          setBase64Input(encoded)
          setStatus({
            kind: 'fileEncoded',
            fileName: file.name,
            size: formatByteSize(bytes.byteLength),
            b64Chars: encoded.length,
            ms: (performance.now() - start).toFixed(2),
          })
        } catch {
          // Non-UTF-8 binary file
          const loaded: LoadedBinaryFile = { name: file.name, bytes }
          setTextInput('')
          setLoadedBinaryFile(loaded)
          runEncodeBinaryFile(loaded, encodeOptions)
        }
      } catch {
        toast({ title: t.fileReadFailed, description: t.fileReadFailedDesc, variant: 'destructive' })
      }
    },
    [encodeOptions, runEncodeBinaryFile, t]
  )

  // File drop onto Base64 panel (loads Base64 text from .b64/.txt file)
  const handleBase64File = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast({
          title: t.fileTooLarge,
          description: t.fileTooLargeDesc(MAX_FILE_SIZE_MB),
          variant: 'destructive',
        })
        return
      }
      try {
        const content = await file.text()
        setBase64Input(content)
        runDecodeBase64(content, true)
      } catch {
        toast({ title: t.fileReadFailed, description: t.fileReadFailedDesc, variant: 'destructive' })
      }
    },
    [runDecodeBase64, t]
  )

  // Download decoded binary file
  const handleDownloadBinary = useCallback(() => {
    if (!decodedBinary) return
    const ext = extensionFromMime(decodedBinary.mimeType)
    const fileName = `decoded.${ext}`
    triggerBinaryDownload(decodedBinary.bytes, fileName, decodedBinary.mimeType)
    toast({ title: t.downloaded, description: t.downloadedDesc(fileName) })
  }, [decodedBinary, t])

  // Clipboard copy with proper timer reset & cleanup
  const copyValue = useCallback(
    async (value: string, which: 'text' | 'base64') => {
      if (!value) {
        toast({
          title: t.noContentToCopy,
          description: t.noContentToCopyDesc,
          variant: 'destructive',
        })
        return
      }
      try {
        await navigator.clipboard.writeText(value)
        if (which === 'text') {
          if (copyTextTimerRef.current) clearTimeout(copyTextTimerRef.current)
          setCopiedText(true)
          copyTextTimerRef.current = setTimeout(() => {
            setCopiedText(false)
            copyTextTimerRef.current = null
          }, 1600)
        } else {
          if (copyBase64TimerRef.current) clearTimeout(copyBase64TimerRef.current)
          setCopiedBase64(true)
          copyBase64TimerRef.current = setTimeout(() => {
            setCopiedBase64(false)
            copyBase64TimerRef.current = null
          }, 1600)
        }
      } catch {
        toast({ title: t.copyFailed, description: t.copyFailedDesc, variant: 'destructive' })
      }
    },
    [t]
  )

  // Clipboard paste with accurate paste error toast
  const pasteInto = useCallback(
    async (which: 'text' | 'base64') => {
      try {
        const clipboardText = await navigator.clipboard.readText()
        if (which === 'text') {
          handleTextChange(clipboardText)
        } else {
          handleBase64Change(clipboardText)
        }
      } catch {
        toast({ title: t.pasteFailed, description: t.pasteFailedDesc, variant: 'destructive' })
      }
    },
    [handleTextChange, handleBase64Change, t]
  )

  const clearAll = useCallback(() => {
    setTextInput('')
    setBase64Input('')
    setLoadedBinaryFile(null)
    setDecodedBinary(null)
    setStatus({ kind: 'ready' })
    toast({ title: t.cleared, description: t.clearedDesc })
  }, [t])

  // Global keyboard shortcuts: Cmd/Ctrl+Enter to convert, Cmd/Ctrl+Shift+K to clear all
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return

      if (event.key === 'Enter') {
        event.preventDefault()
        if (activePanelRef.current === 'base64' && base64Input.trim().length > 0) {
          handleManualDecode()
        } else if (loadedBinaryFile || textInput.length > 0) {
          handleManualEncode()
        } else if (base64Input.trim().length > 0) {
          handleManualDecode()
        }
      } else if (event.shiftKey && event.key.toLowerCase() === 'k') {
        if (textInput || base64Input || loadedBinaryFile || decodedBinary) {
          event.preventDefault()
          clearAll()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    base64Input,
    textInput,
    loadedBinaryFile,
    decodedBinary,
    handleManualEncode,
    handleManualDecode,
    clearAll,
  ])

  const copyTextCb = useCallback(() => copyValue(textInput, 'text'), [copyValue, textInput])
  const copyBase64Cb = useCallback(() => copyValue(base64Input, 'base64'), [copyValue, base64Input])
  const pasteTextCb = useCallback(() => pasteInto('text'), [pasteInto])
  const pasteBase64Cb = useCallback(() => pasteInto('base64'), [pasteInto])
  const clearTextCb = useCallback(() => handleTextChange(''), [handleTextChange])
  const clearBase64Cb = useCallback(() => handleBase64Change(''), [handleBase64Change])
  const focusTextCb = useCallback(() => {
    activePanelRef.current = 'text'
  }, [])
  const focusBase64Cb = useCallback(() => {
    activePanelRef.current = 'base64'
  }, [])

  const { tone: statusTone, text: statusText } = formatStatus(status, t)

  const commandFlags = useMemo(() => {
    const flags = ['--encode', '--decode']
    if (urlSafe) flags.push('--url-safe')
    if (noPadding) flags.push('--no-pad')
    return flags.join(' ')
  }, [urlSafe, noPadding])

  const b64Badge = useMemo(() => {
    const parts = [urlSafe ? 'base64url' : 'base64']
    if (noPadding) parts.push('no-pad')
    return parts.join(' · ')
  }, [urlSafe, noPadding])

  const inputNotice = loadedBinaryFile
    ? t.binaryFileLoaded(loadedBinaryFile.name, formatByteSize(loadedBinaryFile.bytes.byteLength))
    : decodedBinary
      ? t.binaryBanner(formatByteSize(decodedBinary.bytes.byteLength), decodedBinary.mimeType)
      : null

  const hasAnyContent = Boolean(textInput || base64Input || loadedBinaryFile || decodedBinary)

  return (
    <div className="min-h-screen bg-background text-foreground relative flex flex-col">
      {/* CRT scanlines — dark theme only */}
      <div className="scanlines pointer-events-none fixed inset-0 z-0 hidden dark:block" />
      {/* Faint dot grid */}
      <div className="bg-dot-grid pointer-events-none fixed inset-0 z-0 opacity-40" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 md:px-8 lg:px-6 py-6 md:py-10 flex flex-col flex-grow">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-border">
          <div className="min-w-0">
            <p className="text-xs md:text-sm text-primary select-none truncate">
              $ base64 {commandFlags}
              <span className="cursor-blink ml-1">▌</span>
            </p>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-1.5">
              {t.title}
            </h1>
            <p className="text-muted-foreground text-xs md:text-sm mt-1">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <CmdButton
              onClick={toggleLiveConvert}
              active={isLiveConvert}
              aria-pressed={isLiveConvert}
              title={t.liveConvert}
            >
              [ {t.liveConvert}: {isLiveConvert ? 'on' : 'off'} ]
            </CmdButton>

            <CmdButton
              onClick={toggleUrlSafe}
              active={urlSafe}
              aria-pressed={urlSafe}
              title={t.urlSafeTooltip}
            >
              [ {t.urlSafe} ]
            </CmdButton>

            <CmdButton
              onClick={toggleNoPadding}
              active={noPadding}
              aria-pressed={noPadding}
              title={t.noPaddingTooltip}
            >
              [ {t.noPadding} ]
            </CmdButton>

            <LanguageSelector />

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? t.themeLight : t.themeDark}
              aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
              className="h-7 w-7 inline-flex items-center justify-center rounded-sm border border-transparent text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/60 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Workspace */}
        <main className="relative grid lg:grid-cols-2 gap-4 mt-6 items-stretch">
          <TerminalPanel
            fileName={loadedBinaryFile ? loadedBinaryFile.name : 'input.txt'}
            badge={loadedBinaryFile ? 'binary' : 'utf-8'}
            title={t.plainText}
            value={textInput}
            placeholder={t.textPlaceholder}
            onChange={handleTextChange}
            onFocus={focusTextCb}
            onPaste={pasteTextCb}
            onCopy={copyTextCb}
            onClear={clearTextCb}
            onFileDrop={handleInputFile}
            onDownload={decodedBinary ? handleDownloadBinary : undefined}
            copied={copiedText}
            pasteLabel={t.paste}
            pasteTooltip={t.pasteTooltip}
            copyLabel={t.copy}
            copiedLabel={t.copied}
            clearLabel={t.clear}
            uploadLabel={t.uploadFile}
            uploadTooltip={t.uploadFileTooltip}
            downloadLabel={decodedBinary ? t.downloadFile : undefined}
            downloadTooltip={t.downloadFileTooltip}
            dropHint={t.dropFileHint}
            metrics={textMetrics}
            convertLabel={!isLiveConvert ? t.encode : undefined}
            onConvert={!isLiveConvert ? handleManualEncode : undefined}
            tone={decodedBinary ? 'warning' : 'default'}
            notice={inputNotice}
            hasValueOverride={Boolean(textInput || loadedBinaryFile || decodedBinary)}
          />

          <TerminalPanel
            fileName="output.b64"
            badge={b64Badge}
            title={t.base64Encoded}
            value={base64Input}
            placeholder={t.base64Placeholder}
            onChange={handleBase64Change}
            onFocus={focusBase64Cb}
            onPaste={pasteBase64Cb}
            onCopy={copyBase64Cb}
            onClear={clearBase64Cb}
            onFileDrop={handleBase64File}
            copied={copiedBase64}
            pasteLabel={t.paste}
            pasteTooltip={t.pasteTooltip}
            copyLabel={t.copy}
            copiedLabel={t.copied}
            clearLabel={t.clear}
            dropHint={t.dropFileHint}
            metrics={base64Metrics}
            convertLabel={!isLiveConvert ? t.decode : undefined}
            onConvert={!isLiveConvert ? handleManualDecode : undefined}
            tone={statusTone === 'error' ? 'error' : 'default'}
          />
        </main>

        {/* Command status line */}
        <div className="mt-4 flex items-center gap-2 border border-border bg-card rounded-sm px-3 py-2 text-xs md:text-sm overflow-hidden">
          <span className="text-primary select-none shrink-0">❯</span>
          {statusTone === 'success' && <span className="text-primary shrink-0">✓</span>}
          {statusTone === 'warning' && <span className="text-warning shrink-0">!</span>}
          {statusTone === 'error' && <span className="text-destructive shrink-0">✗</span>}
          <span
            className={cn(
              'truncate',
              statusTone === 'success' && 'text-primary',
              statusTone === 'warning' && 'text-warning',
              statusTone === 'error' && 'text-destructive',
              statusTone === 'ready' && 'text-muted-foreground'
            )}
          >
            {statusText}
          </span>
          {statusTone === 'ready' && <span className="cursor-blink text-primary shrink-0">▌</span>}

          <div className="ml-auto flex items-center gap-1 shrink-0">
            {decodedBinary && (
              <CmdButton onClick={handleDownloadBinary} active title={t.downloadFileTooltip}>
                [ {t.downloadFile} ]
              </CmdButton>
            )}
            <CmdButton onClick={clearAll} disabled={!hasAnyContent} danger>
              [ {t.clearAll} ]
            </CmdButton>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 w-full text-center text-[11px] md:text-xs text-muted-foreground py-5 px-4 border-t border-border select-none flex flex-col items-center gap-1">
        <div>
          <span className="text-primary">$</span> echo &quot;{t.footerText}&quot;
        </div>
        <div className="text-[10px] md:text-[11px] text-muted-foreground/70">
          {t.shortcutsHint}
        </div>
      </footer>
    </div>
  )
}

export default HomePage
