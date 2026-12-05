import {
  Bars3Icon,
  LockClosedIcon,
  MoonIcon,
  SunIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline"
import { Logo } from "@/components/ui/Logo"
import { useAuthStore } from "@/store/authStore"
import { useThemeStore } from "@/store/themeStore"

interface HeaderProps {
  onMenuToggle: () => void
  sidebarOpen: boolean
}

export function Header({ onMenuToggle, sidebarOpen }: HeaderProps) {
  const user = useAuthStore((state) => state.user)
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
      <div className="flex h-full items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuToggle}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 md:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? (
              <XMarkIcon className="h-5 w-5" />
            ) : (
              <Bars3Icon className="h-5 w-5" />
            )}
          </button>
          <div className="md:hidden">
            <Logo size="sm" />
          </div>
          <div className="hidden items-center gap-2 text-sm text-slate-500 md:flex dark:text-slate-400">
            <LockClosedIcon className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            <span>Private workspace</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {user?.email && (
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold uppercase text-primary-800 dark:bg-primary-950 dark:text-primary-200">
                {user.email.charAt(0)}
              </span>
              <span className="max-w-48 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                {user.email}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
