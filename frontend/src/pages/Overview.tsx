import {
  ArrowDownTrayIcon,
  ArrowRightIcon,
  KeyIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
} from "@heroicons/react/24/outline"
import { Link } from "react-router-dom"
import { Card } from "@/components/ui/Card"

const capabilities = [
  {
    icon: ShieldCheckIcon,
    title: "Keep logins protected",
    description:
      "Save account passwords in one place. Vault passwords are encrypted before they are stored.",
  },
  {
    icon: MagnifyingGlassIcon,
    title: "Find things quickly",
    description:
      "Search entries, group them into categories, and pin the ones you use most as favorites.",
  },
  {
    icon: SparklesIcon,
    title: "Create stronger passwords",
    description:
      "Generate random passwords, tune their length and character sets, and check password strength.",
  },
  {
    icon: ArrowDownTrayIcon,
    title: "Keep a local backup",
    description:
      "Download an encrypted ZIP backup to your device. It is protected by your master password.",
  },
]

const steps = [
  {
    number: "01",
    title: "Add your credentials",
    description:
      "Save a login with its title, username, password, and optional notes or category.",
  },
  {
    number: "02",
    title: "Unlock only when needed",
    description:
      "Confirm your master password to reveal or copy a saved password.",
  },
  {
    number: "03",
    title: "Stay organized and backed up",
    description:
      "Use search and favorites, generate new passwords, choose a theme, and download an encrypted backup in Settings.",
  },
]

export default function OverviewPage() {
  return (
    <div className="space-y-8">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-primary-950 via-slate-900 to-slate-950 px-6 py-8 text-white shadow-xl shadow-slate-950/10 sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute right-8 -top-24 -z-10 h-72 w-72 rounded-full bg-primary-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 right-0 -z-10 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-200">
          Your secure workspace
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          A calmer way to manage your digital life.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
          Keep the credentials you rely on organized, create stronger passwords,
          and stay in control of your backups.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/vault"
            className="btn-primary !bg-primary-400 !text-slate-950 hover:!bg-primary-300"
          >
            Open my vault
            <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/generator"
            className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/15"
          >
            <KeyIcon className="h-4 w-4" aria-hidden="true" />
            Generate a password
          </Link>
        </div>
        <div className="mt-7 flex items-center gap-2 text-xs text-slate-300">
          <LockClosedIcon className="h-4 w-4 text-primary-300" aria-hidden="true" />
          Your master password protects access to your vault.
        </div>
      </section>

      <section aria-labelledby="capabilities-heading">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">
            Your toolkit
          </p>
          <h2
            id="capabilities-heading"
            className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white"
          >
            Everything you can do with Vaultly
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {capabilities.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                {description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <Card className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              <TagIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 dark:text-primary-300">
                A simple routine
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
                Get started in three steps
              </h2>
            </div>
          </div>
          <ol className="mt-6 space-y-5">
            {steps.map((step) => (
              <li key={step.number} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card variant="accent" className="flex flex-col items-start p-6 sm:p-7">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <LockClosedIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
            One important thing
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
            Your master password cannot be recovered. Keep it somewhere safe,
            choose a theme in Settings, and download an encrypted backup for
            your device.
          </p>
          <Link
            to="/settings"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-800 transition-colors hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-200"
          >
            Visit Settings
            <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>
    </div>
  )
}
