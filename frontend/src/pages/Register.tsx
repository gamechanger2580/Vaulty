import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import axios from "axios"
import {
  ArrowPathIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline"
import { AuthShell } from "@/components/layout/AuthShell"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { useToastNotification } from "@/hooks/useToastNotification"
import { authService } from "@/services/api"
import { generatePassword } from "@/utils/crypto"

export default function RegisterPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [generatedPassword, setGeneratedPassword] = useState("")
  const [showGenerated, setShowGenerated] = useState(false)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { success, error } = useToastNotification()

  const handleGenerate = () => {
    setGeneratedPassword(generatePassword())
    setShowGenerated(true)
  }

  const handleUseGenerated = () => {
    setPassword(generatedPassword)
    setConfirmPassword(generatedPassword)
    setShowGenerated(false)
  }

  const handleCopyGenerated = async () => {
    try {
      await navigator.clipboard.writeText(generatedPassword)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      error("Could not copy the password. Select and copy it manually.")
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (password !== confirmPassword) {
      error("Those passwords do not match")
      return
    }

    if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      error("Use at least 12 characters with uppercase, lowercase, and a number")
      return
    }

    setLoading(true)
    try {
      await authService.register(email, password)
      success("Your account has been created")
      navigate("/login?registered=true")
    } catch (requestError: unknown) {
      const message = axios.isAxiosError(requestError)
        ? requestError.response?.data?.detail || "Unable to create your account. Try again."
        : "Unable to create your account. Please try again."
      error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Start with a secure space"
      title="Create your vault."
      description="One account for the credentials you want to keep safe and close."
      footer={
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          Already have a vault?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary-700 transition-colors hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
        <Input
          id="password"
          type="password"
          label="Master password"
          placeholder="At least 12 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          helperText="Use uppercase, lowercase, and a number. This password cannot be reset."
          required
        />
        <Input
          id="confirm-password"
          type="password"
          label="Confirm master password"
          placeholder="Enter it once more"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          required
        />

        <button
          type="button"
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 transition-colors hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
        >
          <ArrowPathIcon className="h-4 w-4" />
          Generate a strong master password
        </button>

        {showGenerated && (
          <div className="rounded-2xl border border-primary-200 bg-primary-50/70 p-4 dark:border-primary-900/70 dark:bg-primary-950/30">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-800 dark:text-primary-300">
              Generated password
            </p>
            <code className="mt-2 block break-all rounded-xl bg-white px-3 py-3 font-mono text-sm text-slate-900 dark:bg-slate-950 dark:text-slate-100">
              {generatedPassword}
            </code>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={handleUseGenerated}>
                Use this password
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={handleCopyGenerated}>
                {copied ? <CheckIcon className="h-4 w-4" /> : <ClipboardDocumentIcon className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800/70 dark:text-slate-400">
          <LockClosedIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400" />
          Your vault passwords are encrypted. Keep your master password safe; it cannot be recovered.
        </div>
        <Button type="submit" disabled={loading} className="w-full !py-3">
          {loading ? "Creating your vault..." : "Create account"}
        </Button>
      </form>
    </AuthShell>
  )
}
