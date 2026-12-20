import { useEffect, useRef, useState } from 'react'
import { CmdButton } from '@/components/CmdButton'
import { languages, useI18nStore, type Language } from '@/store/i18n-store'
import { cn } from '@/lib/utils'

const languageEntries = Object.entries(languages) as [Language, { name: string; flag: string }][]

export function LanguageSelector() {
  const currentLanguage = useI18nStore((s) => s.currentLanguage)
  const setLanguage = useI18nStore((s) => s.setLanguage)
  const t = useI18nStore((s) => s.t)

  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <CmdButton
        onClick={() => setOpen((prev) => !prev)}
        active={open}
        title={t.languageSelector}
        aria-label={t.languageSelector}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        [ {currentLanguage} ]
      </CmdButton>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 z-50 min-w-[152px] rounded-sm border border-border bg-popover p-1 shadow-lg font-mono"
        >
          {languageEntries.map(([code, { name, flag }]) => {
            const selected = currentLanguage === code
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setLanguage(code)
                  setOpen(false)
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs rounded-sm transition-colors cursor-pointer text-left',
                  'hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:bg-accent',
                  selected ? 'text-primary font-semibold' : 'text-popover-foreground'
                )}
              >
                <span className="text-sm leading-none">{flag}</span>
                <span>{name}</span>
                {selected && <span className="ml-auto text-primary">✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
