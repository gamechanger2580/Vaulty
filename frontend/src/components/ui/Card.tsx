import { HTMLAttributes, forwardRef } from "react"

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "outlined" | "accent"
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className = "", variant = "default", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.04]
          dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/10
          ${variant === "outlined" ? "border-slate-300 dark:border-slate-700" : ""}
          ${variant === "accent" ? "border-primary-200 shadow-lg shadow-primary-900/[0.06] dark:border-primary-900/70" : ""}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    )
  },
)

Card.displayName = "Card"