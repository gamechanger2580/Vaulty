import type { ReactNode } from "react"
import {
  ArrowUpRightIcon,
  LockClosedIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline"
import { Logo } from "@/components/ui/Logo"

interface AuthShellProps {
  eyebrow: string
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
}

export function AuthShell({
  eyebrow,
  title,
  description,
  footer,
  children,
}: AuthShellProps) {
  return (
    <main className="auth-page min-h-screen">
      <section className="auth-story relative hidden min-h-screen overflow-hidden px-10 py-10 lg:flex lg:w-[52%] lg:flex-col lg:justify-between xl:px-16">
        <div className="auth-orb auth-orb-one" aria-hidden="true" />
        <div className="auth-orb auth-orb-two" aria-hidden="true" />
        <div className="relative z-10">
          <Logo size="lg" />
          <div className="mt-24 max-w-xl">
            <p className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">
              <span className="h-px w-8 bg-emerald-300/70" />
              A calmer kind of security
            </p>
            <h2 className="max-w-lg text-5xl font-semibold leading-[1.08] tracking-tight text-white xl:text-6xl">
              Your digital life,{" "}
              <span className="text-emerald-300">under lock</span> and key.
            </h2>
            <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
              Keep the details you rely on close, organized, and protected by
              encryption you control.
            </p>
          </div>
          <div className="auth-preview mt-12 max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-300">
                  <ShieldCheckIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">Vault protected</p>
                  <p className="mt-0.5 text-xs text-slate-400">Your space is ready</p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-300/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Private
              </span>
            </div>
            <div className="mt-5 h-px bg-white/10" />
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <LockClosedIcon className="h-4 w-4 text-emerald-300" />
              One key. One secure place.
              <ArrowUpRightIcon className="ml-auto h-4 w-4" />
            </div>
          </div>
        </div>
        <p className="relative z-10 text-xs text-slate-500">
          Built for peace of mind. Designed for everyday use.
        </p>
      </section>

      <section className="auth-form-side flex min-h-screen flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-8 lg:hidden">
            <Logo size="md" />
          </div>
          <div className="auth-form-card rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-900/[0.06] sm:p-10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
              {description}
            </p>
            <div className="mt-8">{children}</div>
            <div className="mt-7 border-t border-slate-100 pt-6 dark:border-slate-800">
              {footer}
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
            Your vault is yours. Keep your master password somewhere safe.
          </p>
        </div>
      </section>
    </main>
  )
}
