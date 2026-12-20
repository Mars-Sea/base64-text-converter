import { X } from 'lucide-react'
import { useToastStore } from '@/store/toast-store'
import { cn } from '@/lib/utils'

export function TerminalToaster() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((item) => {
        const isDestructive = item.variant === 'destructive'
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-sm border bg-card px-3.5 py-2.5 shadow-lg text-xs',
              isDestructive
                ? 'border-destructive/60 text-destructive'
                : 'border-primary/40 text-foreground'
            )}
          >
            <span className={cn('shrink-0 select-none font-bold', isDestructive ? 'text-destructive' : 'text-primary')}>
              {isDestructive ? '✗' : '✓'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{item.title}</p>
              {item.description && (
                <p className={cn('mt-0.5 leading-snug', isDestructive ? 'text-destructive/85' : 'text-muted-foreground')}>
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Close notification"
              className="shrink-0 p-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
