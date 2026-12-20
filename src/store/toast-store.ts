import { create } from 'zustand'

export type ToastVariant = 'default' | 'destructive'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastInput {
  title: string
  description?: string
  variant?: ToastVariant
  durationMs?: number
}

interface ToastState {
  toasts: ToastItem[]
  push: (input: ToastInput) => string
  dismiss: (id: string) => void
}

const MAX_TOASTS = 3
const DEFAULT_DURATION_MS = 3200
const timers = new Map<string, ReturnType<typeof setTimeout>>()
let seq = 0

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: ({ title, description, variant = 'default', durationMs = DEFAULT_DURATION_MS }) => {
    const id = String(++seq)
    const item: ToastItem = { id, title, description, variant }

    set((state) => {
      const next = [item, ...state.toasts]
      const dropped = next.slice(MAX_TOASTS)
      for (const d of dropped) {
        const timer = timers.get(d.id)
        if (timer) {
          clearTimeout(timer)
          timers.delete(d.id)
        }
      }
      return { toasts: next.slice(0, MAX_TOASTS) }
    })

    const timer = setTimeout(() => {
      timers.delete(id)
      get().dismiss(id)
    }, durationMs)
    timers.set(id, timer)

    return id
  },
  dismiss: (id) => {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }))
  },
}))

export function toast(input: ToastInput) {
  return useToastStore.getState().push(input)
}
