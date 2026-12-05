import { useState } from "react"
import axios from "axios"
import {
  CheckCircleIcon,
  LockClosedIcon,
  MoonIcon,
  SunIcon,
} from "@heroicons/react/24/outline"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { useToastNotification } from "@/hooks/useToastNotification"
import { vaultService } from "@/services/api"
import { useAuthStore } from "@/store/authStore"
import { useThemeStore, type Theme } from "@/store/themeStore"

const themeChoices: {
  value: Theme
  label: string
  description: string
  icon: typeof SunIcon
}[] = [
  {
    value: "light",
    label: "Light",
    description: "A bright, clear workspace",
    icon: SunIcon,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Easy on the eyes after hours",
    icon: MoonIcon,
  },
]

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user)
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const { success, error } = useToastNotification()
  const [backupPassword, setBackupPassword] = useState("")
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownloadExport = async () => {
    if (!backupPassword) {
      error("Enter your master password to create an encrypted backup")
      return
    }

    setIsDownloading(true)
    try {
      const response = await vaultService.downloadExport(backupPassword)
      const objectUrl = window.URL.createObjectURL(response.data)
      const disposition = response.headers["content-disposition"] as string | undefined
      const fileName =
        disposition?.match(/filename="?([^";]+)"?/i)?.[1] ??
        "vaultly-backup.zip"
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000)
      setBackupPassword("")
      success("Your encrypted backup is downloading")
    } catch (requestError: unknown) {
      error(await getApiErrorMessage(requestError))
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">
          Preferences
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
          Settings
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Make Vaulty feel like yours and keep a secure copy of your vault.
        </p>
      </header>

      <section aria-labelledby="appearance-heading">
        <div className="mb-4">
          <h2 id="appearance-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Appearance
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choose the look that works best for you.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {themeChoices.map((choice) => {
            const Icon = choice.icon
            const selected = theme === choice.value
            return (
              <button
                key={choice.value}
                type="button"
                onClick={() => setTheme(choice.value)}
                aria-pressed={selected}
                className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                  selected
                    ? "border-primary-300 bg-primary-50/70 shadow-sm shadow-primary-900/5 dark:border-primary-800 dark:bg-primary-950/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-900/70"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? "bg-primary-100 text-primary-800 dark:bg-primary-900/70 dark:text-primary-200"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {choice.label}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                    {choice.description}
                  </span>
                </span>
                {selected && (
                  <CheckCircleIcon className="h-5 w-5 shrink-0 text-primary-700 dark:text-primary-300" />
                )}
              </button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="backup-heading">
        <div className="mb-4">
          <h2 id="backup-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Encrypted backup
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Download a protected copy directly to this device.
          </p>
        </div>
        <Card variant="accent" className="p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              <LockClosedIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Your vault, safely packed
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                The ZIP backup is encrypted with your master password before it
                downloads. Keep both the file and password somewhere private.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Input
              id="backup-master-password"
              type="password"
              label="Confirm master password"
              placeholder="Enter your master password"
              value={backupPassword}
              onChange={(event) => setBackupPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <Button
              type="button"
              onClick={handleDownloadExport}
              disabled={isDownloading || !backupPassword}
              isLoading={isDownloading}
              className="w-full sm:w-auto"
            >
              {isDownloading ? "Preparing backup" : "Download ZIP backup"}
            </Button>
          </div>
        </Card>
      </section>

      <section aria-labelledby="account-heading">
        <div className="mb-4">
          <h2 id="account-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Account
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your signed-in Vaulty account.
          </p>
        </div>
        <Card className="flex items-center gap-4 p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {user?.email?.charAt(0) ?? "V"}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Email address
            </p>
            <p className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-white">
              {user?.email ?? "Account"}
            </p>
          </div>
          <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 sm:inline-flex dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            Signed in
          </span>
        </Card>
      </section>
    </div>
  )
}

async function getApiErrorMessage(requestError: unknown): Promise<string> {
  if (!axios.isAxiosError(requestError)) {
    return "Backup download failed. Please try again."
  }

  const data = requestError.response?.data
  if (data instanceof Blob) {
    try {
      const payload = JSON.parse(await data.text())
      return payload.detail || "Backup download failed. Please try again."
    } catch {
      return "Backup download failed. Please try again."
    }
  }
  return data?.detail || requestError.message || "Backup download failed."
}
