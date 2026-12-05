import { ShieldCheckIcon } from "@heroicons/react/24/outline"

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
}

export function Logo({ size = "md", className = "" }: LogoProps) {
  const sizes = {
    sm: { container: "w-6 h-6", icon: "h-4 w-4", text: "text-lg" },
    md: { container: "w-8 h-8", icon: "h-5 w-5", text: "text-xl" },
    lg: { container: "w-10 h-10", icon: "h-6 w-6", text: "text-2xl" },
    xl: { container: "w-14 h-14", icon: "h-8 w-8", text: "text-3xl" },
  }

  const s = sizes[size]

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={`${s.container} flex items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg shadow-primary-900/20`}>
        <ShieldCheckIcon className={`${s.icon} text-white`} aria-hidden="true" />
      </div>
      <span className={`font-bold text-slate-900 dark:text-white ${s.text} tracking-tight`}>
        Vaulty
      </span>
    </div>
  )
}