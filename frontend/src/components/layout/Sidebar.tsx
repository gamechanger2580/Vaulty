import { NavLink, useNavigate } from "react-router-dom"
import {
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  KeyIcon,
  Squares2X2Icon,
  SquaresPlusIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline"
import { Logo } from "@/components/ui/Logo"
import { useAuthStore } from "@/store/authStore"
import { useVaultStore } from "@/store/vaultStore"

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: "Overview", icon: SquaresPlusIcon, path: "/dashboard" },
  { name: "My vault", icon: ShieldCheckIcon, path: "/vault" },
  { name: "Categories", icon: Squares2X2Icon, path: "/categories" },
  { name: "Password generator", icon: KeyIcon, path: "/generator" },
  { name: "Settings", icon: Cog6ToothIcon, path: "/settings" },
]

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const clearVault = useVaultStore((state) => state.clearVault)

  const signOut = () => {
    clearAuth()
    clearVault()
    onClose()
    navigate("/login")
  }

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-[2px] md:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}
      <aside
        className={`fixed bottom-0 left-0 top-16 z-30 flex w-[min(19rem,88vw)] flex-col border-r border-slate-200 bg-white transition-transform duration-200 md:w-64 md:translate-x-0 dark:border-slate-800 dark:bg-slate-950 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Main navigation"
      >
        <div className="hidden h-16 items-center border-b border-slate-100 px-6 md:flex dark:border-slate-900">
          <Logo size="md" />
        </div>
        <div className="px-5 pb-2 pt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
            Workspace
          </p>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Main">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/dashboard"}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary-50 text-primary-800 dark:bg-primary-950/70 dark:text-primary-200"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        isActive
                          ? "text-primary-700 dark:text-primary-300"
                          : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                      }`}
                    />
                    {item.name}
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-600 dark:bg-primary-300" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
        <div className="border-t border-slate-100 p-4 dark:border-slate-900">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold uppercase text-primary-800 dark:bg-primary-950 dark:text-primary-200">
              {user?.email?.charAt(0) ?? "V"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                {user?.email ?? "Your account"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-500">
                Personal vault
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
