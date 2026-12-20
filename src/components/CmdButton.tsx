import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface CmdButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  danger?: boolean
  active?: boolean
}

/** Terminal-style command button: [ cmd ] */
export function CmdButton({
  children,
  danger,
  active,
  className,
  type = 'button',
  ...props
}: CmdButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'h-7 px-2 text-xs max-sm:h-6 max-sm:px-1.5 max-sm:text-[11px] rounded-sm border border-transparent transition-colors duration-150',
        'inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer',
        'text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/10',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/60',
        'disabled:opacity-40 disabled:pointer-events-none',
        active && 'text-primary border-primary/40 bg-primary/10',
        danger && 'hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
