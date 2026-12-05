import { useEffect, useState } from "react"
import { ClipboardDocumentIcon, CheckIcon, ArrowPathIcon, ShieldCheckIcon } from "@heroicons/react/24/outline"
import { GeneratorOptions, GeneratedPassword, StrengthResponse } from "@/types"
import { api } from "@/services/api"
import { useToastNotification } from "@/hooks/useToastNotification"
import { copyToClipboard, getStrengthLabel } from "@/utils/crypto"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"

export default function GeneratorPage() {
  const [options, setOptions] = useState<GeneratorOptions>({
    length: 16,
    use_uppercase: true,
    use_lowercase: true,
    use_numbers: true,
    use_symbols: true,
    exclude_similar: false,
    exclude_ambiguous: false,
  })
  const [result, setResult] = useState<GeneratedPassword | null>(null)
  const [strength, setStrength] = useState<StrengthResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [strengthInput, setStrengthInput] = useState("")
  const { success, error } = useToastNotification()

  const generate = async () => {
    setLoading(true)
    try {
      const response = await api.post<GeneratedPassword>("/generator/generate", options)
      setResult(response.data)
    } catch (err: any) {
      error(err.message || "Generation failed")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!strengthInput) {
      setStrength(null)
      return undefined
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      try {
        const response = await api.post<StrengthResponse>(
          "/generator/strength",
          { password: strengthInput },
          { signal: controller.signal },
        )
        setStrength(response.data)
      } catch (err: any) {
        if (!controller.signal.aborted) {
          error(err.response?.data?.detail || err.message || "Strength check failed")
        }
      }
    }, 300)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [strengthInput, error])

  const handleCopy = async () => {
    if (!result) return
    const ok = await copyToClipboard(result.password)
    if (ok) {
      setCopied(true)
      success("Password copied to clipboard")
      setTimeout(() => setCopied(false), 2000)
    } else {
      error("Failed to copy")
    }
  }

  const toggleOption = (key: keyof GeneratorOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const presets = {
    Strong: { length: 20, exclude_similar: true },
    Memorable: { length: 16, use_symbols: false, exclude_similar: true },
    PIN: { length: 6, use_uppercase: false, use_lowercase: false, use_numbers: true, use_symbols: false },
  }

  const setPreset = (preset: keyof typeof presets) => {
    setOptions((prev) => ({ ...prev, ...presets[preset] }))
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">
          Make a strong impression
        </p>
        <div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Password generator
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Create a strong, random password and tune it to your needs.
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Quick presets
        </span>
        {Object.keys(presets).map((preset) => (
          <Button
            key={preset}
            variant="secondary"
            size="sm"
            onClick={() => setPreset(preset as keyof typeof presets)}
            className="text-xs"
          >
            {preset}
          </Button>
        ))}
      </div>

      {/* Generator Options */}
      <Card className="p-6">
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Length</label>
              <span className="rounded-lg bg-primary-50 px-2.5 py-1 font-mono text-sm font-bold text-primary-800 dark:bg-primary-950 dark:text-primary-200">
                {options.length}
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={128}
              value={options.length}
              onChange={(e) => setOptions((prev) => ({ ...prev, length: parseInt(e.target.value) }))}
              className="w-full accent-primary-600"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>8</span>
              <span>128</span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Checkbox
              label="Uppercase"
              checked={options.use_uppercase}
              onChange={() => toggleOption("use_uppercase")}
            />
            <Checkbox
              label="Lowercase"
              checked={options.use_lowercase}
              onChange={() => toggleOption("use_lowercase")}
            />
            <Checkbox
              label="Numbers"
              checked={options.use_numbers}
              onChange={() => toggleOption("use_numbers")}
            />
            <Checkbox
              label="Symbols"
              checked={options.use_symbols}
              onChange={() => toggleOption("use_symbols")}
            />
            <Checkbox
              label="Exclude similar"
              checked={options.exclude_similar ?? false}
              onChange={() => toggleOption("exclude_similar")}
            />
            <Checkbox
              label="Exclude ambiguous"
              checked={options.exclude_ambiguous ?? false}
              onChange={() => toggleOption("exclude_ambiguous")}
            />
          </div>

          <Button onClick={generate} disabled={loading} isLoading={loading} className="w-full">
            {loading ? "Generating..." : "Generate a password"}
          </Button>
        </div>
      </Card>

      {/* Result */}
      {result && (
        <Card variant="accent" className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Generated password</h3>
            <div className={`text-xs font-medium px-2 py-1 rounded ${getStrengthLabel(result.entropy_bits).color}`}>
              {result.strength}
            </div>
          </div>
          <div className="relative">
            <code className="block rounded-xl border border-slate-200 bg-slate-50 p-4 pr-12 font-mono text-lg text-slate-900 break-all dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              {result.password}
            </code>
            <button
              onClick={handleCopy}
              className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-colors ${
                copied
                  ? "text-green-600 dark:text-green-400"
                  : "text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
              }`}
              aria-label="Copy password"
            >
              {copied ? <CheckIcon className="h-5 w-5" /> : <ClipboardDocumentIcon className="h-5 w-5" />}
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {Math.round(result.entropy_bits)} bits of entropy
          </p>
        </Card>
      )}

      {/* Strength Checker */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Password strength checker</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Check a password before you save it.</p>
          </div>
          <button onClick={generate} className="text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400">
            <ArrowPathIcon className="h-4 w-4 inline mr-1" />
            Regenerate
          </button>
        </div>
        <div className="space-y-3">
          <Input
            id="strength-input"
            type="text"
            value={strengthInput}
            onChange={(e) => {
              setStrengthInput(e.target.value)
              setStrength(null)
            }}
            placeholder="Type a password to check its strength..."
          />
          {strength && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className={`h-5 w-5 ${strength.color_class}`} />
                <span className={`font-medium ${strength.color_class}`}>{strength.strength_label}</span>
                <span className="text-xs text-slate-400 ml-auto">{Math.round(strength.entropy_bits)} bits</span>
              </div>
              {strength.suggestions.length > 0 && (
                <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                  {strength.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-slate-300 dark:text-slate-600 mt-0.5">→</span>
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="group flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 transition-colors hover:border-primary-200 hover:bg-primary-50/50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-primary-900 dark:hover:bg-primary-950/20">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 focus:ring-2 focus:ring-offset-0 dark:border-slate-600"
      />
      <span className="text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
        {label}
      </span>
    </label>
  )
}