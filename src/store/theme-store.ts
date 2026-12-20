import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark'

interface ThemeState {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

function applyThemeToDocument(theme: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#080d09' : '#f1f4ee')
  }
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'dark',
      toggleTheme: () =>
        set((state) => {
          const nextTheme: Theme = state.theme === 'light' ? 'dark' : 'light'
          applyThemeToDocument(nextTheme)
          return { theme: nextTheme }
        }),
      setTheme: (theme: Theme) => {
        applyThemeToDocument(theme)
        set({ theme })
      },
    }),
    {
      name: 'base64-converter-theme',
      partialize: (state) => ({ theme: state.theme }),
      onRehydrateStorage: () => (state) => {
        applyThemeToDocument(state?.theme ?? 'dark')
      },
    }
  )
)
