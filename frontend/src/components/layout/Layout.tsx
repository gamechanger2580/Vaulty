import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"
import { useAuthStore } from "@/store/authStore"

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Header
        onMenuToggle={() => setSidebarOpen((open) => !open)}
        sidebarOpen={sidebarOpen}
      />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="min-h-[calc(100vh-4rem)] pt-16 md:pl-64">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
          <Outlet />
        </div>
        <footer className="border-t border-slate-200/70 px-4 py-5 sm:px-6 lg:px-10 dark:border-slate-800">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:text-slate-500">
            <p>Vaulty · Keep your digital life in good hands.</p>
            <p>Encrypted locally with your master password.</p>
          </div>
        </footer>
      </main>
    </div>
  )
}
