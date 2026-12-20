import { useRef, useState, type DragEvent } from 'react'
import { CmdButton } from '@/components/CmdButton'
import type { TextMetrics } from '@/lib/base64'
import { cn } from '@/lib/utils'

export interface TerminalPanelProps {
  fileName: string
  badge: string
  title: string
  value: string
  placeholder: string
  onChange: (value: string) => void
  onFocus?: () => void
  onPaste: () => void
  onCopy: () => void
  onClear: () => void
  onFileDrop?: (file: File) => void
  onDownload?: () => void
  copied: boolean
  pasteLabel: string
  pasteTooltip: string
  copyLabel: string
  copiedLabel: string
  clearLabel: string
  uploadLabel?: string
  uploadTooltip?: string
  downloadLabel?: string
  downloadTooltip?: string
  dropHint?: string
  metrics: TextMetrics
  convertLabel?: string
  onConvert?: () => void
  tone?: 'default' | 'error' | 'warning'
  notice?: string | null
  hasValueOverride?: boolean
}

export function TerminalPanel({
  fileName,
  badge,
  title,
  value,
  placeholder,
  onChange,
  onFocus,
  onPaste,
  onCopy,
  onClear,
  onFileDrop,
  onDownload,
  copied,
  pasteLabel,
  pasteTooltip,
  copyLabel,
  copiedLabel,
  clearLabel,
  uploadLabel,
  uploadTooltip,
  downloadLabel,
  downloadTooltip,
  dropHint,
  metrics,
  convertLabel,
  onConvert,
  tone = 'default',
  notice,
  hasValueOverride,
}: TerminalPanelProps) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasContent = hasValueOverride ?? Boolean(value)

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!onFileDrop) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!onFileDrop) return
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!onFileDrop) return
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) {
      onFileDrop(file)
    }
  }

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'relative flex flex-col border bg-card rounded-sm overflow-hidden shadow-sm transition-colors',
        'focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20',
        tone === 'error' && 'border-destructive/60 focus-within:border-destructive/80 focus-within:ring-destructive/20',
        tone === 'warning' && 'border-warning/60 focus-within:border-warning/80 focus-within:ring-warning/20',
        isDragging && 'border-primary ring-2 ring-primary/30'
      )}
    >
      {/* Window title bar */}
      <div className="flex items-center gap-3 px-3 py-2 border-b border-border bg-muted/50 select-none">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
        </div>
        <span className="text-xs text-muted-foreground truncate">~/{fileName}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/70 tabular-nums sm:hidden shrink-0">
          {metrics.chars}c · {metrics.bytes}b
        </span>
        <span className="ml-auto text-[10px] text-muted-foreground/80 border border-border rounded-sm px-1.5 py-0.5 shrink-0 max-sm:hidden">
          {badge}
        </span>
      </div>

      {/* Optional inline notice banner (binary payload / loaded binary file) */}
      {notice && (
        <div
          className={cn(
            'px-3 py-1.5 text-[11px] border-b border-border flex items-center gap-2',
            tone === 'warning'
              ? 'bg-warning/10 text-warning'
              : 'bg-primary/10 text-primary'
          )}
        >
          <span className="shrink-0 select-none">!</span>
          <span className="leading-snug">{notice}</span>
        </div>
      )}

      {/* Editor area */}
      <div className="relative flex-1 flex">
        <textarea
          aria-label={title}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="w-full h-[260px] md:h-[320px] resize-none border-0 rounded-none bg-transparent px-4 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
        />

        {isDragging && dropHint && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-card/90 backdrop-blur-[1px] border-2 border-dashed border-primary/70 m-2 rounded-sm">
            <span className="text-xs md:text-sm text-primary font-semibold px-3 py-1.5 rounded-sm bg-primary/10 border border-primary/30">
              $ {dropHint}
            </span>
          </div>
        )}
      </div>

      {/* Hidden file input for file picker */}
      {onFileDrop && (
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFileDrop(file)
            event.target.value = ''
          }}
        />
      )}

      {/* Status + action bar */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 px-1.5 py-1.5 border-t border-border bg-muted/30">
        <div className="flex items-center gap-1.5 pl-1 text-[10px] md:text-xs text-muted-foreground whitespace-nowrap min-w-0 tabular-nums max-sm:hidden">
          <span>{metrics.chars}c</span>
          <span className="text-border">|</span>
          <span>{metrics.lines}l</span>
          <span className="text-border">|</span>
          <span>{metrics.bytes}b</span>
        </div>

        <div className="flex items-center gap-0.5 ml-auto max-w-full overflow-x-auto">
          {onFileDrop && uploadLabel && (
            <CmdButton
              onClick={() => fileInputRef.current?.click()}
              title={uploadTooltip}
            >
              [ {uploadLabel} ]
            </CmdButton>
          )}
          {onDownload && downloadLabel && (
            <CmdButton
              onClick={onDownload}
              title={downloadTooltip}
              active
            >
              [ {downloadLabel} ]
            </CmdButton>
          )}
          <CmdButton onClick={onPaste} title={pasteTooltip}>
            [ {pasteLabel} ]
          </CmdButton>
          {convertLabel && onConvert && (
            <CmdButton onClick={onConvert} disabled={!hasContent} active>
              [ {convertLabel} ]
            </CmdButton>
          )}
          <CmdButton onClick={onCopy} disabled={!value} active={copied} className="min-w-[82px]">
            [ {copied ? `${copiedLabel} ✓` : copyLabel} ]
          </CmdButton>
          <CmdButton onClick={onClear} disabled={!hasContent} danger>
            [ {clearLabel} ]
          </CmdButton>
        </div>
      </div>
    </section>
  )
}
