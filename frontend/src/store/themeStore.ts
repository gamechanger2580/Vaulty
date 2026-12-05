import { create } from "zustand"

export type Theme = "light" | "dark"

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "dark"
  const savedTheme = window.localStorage.getItem("vaultly-theme")
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

function applyTheme(theme: Theme) {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }
}

const initialTheme = getInitialTheme()
applyTheme(initialTheme)

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: initialTheme,
  setTheme: (theme) => {
    window.localStorage.setItem("vaultly-theme", theme)
    applyTheme(theme)
    set({ theme })
  },
}))
