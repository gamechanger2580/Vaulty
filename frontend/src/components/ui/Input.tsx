import { InputHTMLAttributes, forwardRef, useState } from "react"
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline"

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  showPasswordToggle?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = "",
      label,
      error,
      helperText,
      id,
      type,
      showPasswordToggle = true,
      ...props
    },
    ref,
  ) => {
    const [passwordVisible, setPasswordVisible] = useState(false)
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-")
    const canRevealPassword = type === "password" && showPasswordToggle

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="label">
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={canRevealPassword && passwordVisible ? "text" : type}
            className={`
              input ${error ? "border-danger focus:border-danger focus:ring-danger/20" : ""}
              ${canRevealPassword ? "pr-12" : ""} ${className}
            `}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          />
          {canRevealPassword && (
            <button
              type="button"
              onClick={() => setPasswordVisible((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
              aria-controls={inputId}
            >
              {passwordVisible ? (
                <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeIcon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-vault-mutedDark">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

Input.displayName = "Input"