import { useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import axios from "axios"
import { LockClosedIcon } from "@heroicons/react/24/outline"
import { AuthShell } from "@/components/layout/AuthShell"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { useToastNotification } from "@/hooks/useToastNotification"
import { authService } from "@/services/api"
import { useAuthStore } from "@/store/authStore"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setAuth = useAuthStore((state) => state.setAuth)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { success, error } = useToastNotification()

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    try {
      const { data } = await authService.login(email, password)
      const user = data.user ?? { id: "", email }
      const tokens = {
        access_token: data.access_token ?? data.accessToken ?? "",
        refresh_token: data.refresh_token ?? data.refreshToken ?? "",
        token_type: data.token_type ?? "bearer",
        expires_in: data.expires_in ?? 900,
      }

      setAuth(user, tokens)
      success("Welcome back to Vaultly")
      navigate("/dashboard", { replace: true })
    } catch (requestError: unknown) {
      const message = axios.isAxiosError(requestError)
        ? requestError.response?.data?.detail || "Unable to sign in. Check your details and try again."
        : "Unable to sign in. Please try again."
      error(message)
    } finally {
      setLoading(false)
    }
  }

  const registered = searchParams.get("registered") === "true"

  return (
    <AuthShell
      eyebrow={registered ? "Account created" : "Welcome back"}
      title={registered ? "Your vault is ready." : "Unlock your vault."}
      description={
        registered
          ? "Sign in with the master password you just created."
          : "Sign in to pick up right where you left off."
      }
      footer={
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          New to Vaulty?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary-700 transition-colors hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
          >
            Create your vault
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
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
          placeholder="Enter your master password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
        <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800/70 dark:text-slate-400">
          <LockClosedIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400" />
          Your master password unlocks your vault. It cannot be recovered if lost.
        </div>
        <Button type="submit" disabled={loading} className="w-full !py-3">
          {loading ? "Unlocking..." : "Unlock vault"}
        </Button>
      </form>
    </AuthShell>
  )
}
