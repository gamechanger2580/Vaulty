/**
 * Client-side password generation utilities.
 * These are for generating master passwords during registration
 * and for generating service passwords. The backend API also provides
 * secure generation.
 */

const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const LOWERCASE = "abcdefghijklmnopqrstuvwxyz"
const NUMBERS = "0123456789"
const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?"

function shuffle(str: string): string {
  return str.split("").sort(() => Math.random() - 0.5).join("")
}

export function generatePassword(options?: {
  length?: number
  uppercase?: boolean
  lowercase?: boolean
  numbers?: boolean
  symbols?: boolean
}): string {
  const opts = {
    length: options?.length ?? 16,
    uppercase: options?.uppercase ?? true,
    lowercase: options?.lowercase ?? true,
    numbers: options?.numbers ?? true,
    symbols: options?.symbols ?? true,
  }

  let charset = ""
  if (opts.lowercase) charset += LOWERCASE
  if (opts.uppercase) charset += UPPERCASE
  if (opts.numbers) charset += NUMBERS
  if (opts.symbols) charset += SYMBOLS

  if (!charset) charset = LOWERCASE + UPPERCASE + NUMBERS

  // Ensure at least one character from each selected category
  let password = ""
  if (opts.lowercase) password += LOWERCASE[Math.floor(Math.random() * LOWERCASE.length)]
  if (opts.uppercase) password += UPPERCASE[Math.floor(Math.random() * UPPERCASE.length)]
  if (opts.numbers) password += NUMBERS[Math.floor(Math.random() * NUMBERS.length)]
  if (opts.symbols) password += SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]

  // Fill remaining characters
  for (let i = password.length; i < opts.length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)]
  }

  return shuffle(password)
}

/**
 * Calculate rough password entropy in bits.
 */
export function calculateEntropy(password: string): number {
  let poolSize = 0
  if (/[a-z]/.test(password)) poolSize += 26
  if (/[A-Z]/.test(password)) poolSize += 26
  if (/\d/.test(password)) poolSize += 10
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32

  if (poolSize === 0) return 0
  return password.length * Math.log2(poolSize)
}

/**
 * Get strength label from entropy.
 */
export function getStrengthLabel(entropy: number): { label: string; color: string } {
  if (entropy < 30) return { label: "Very Weak", color: "text-red-500" }
  if (entropy < 50) return { label: "Weak", color: "text-orange-500" }
  if (entropy < 70) return { label: "Fair", color: "text-yellow-500" }
  if (entropy < 90) return { label: "Good", color: "text-green-500" }
  return { label: "Strong", color: "text-emerald-500" }
}

/**
 * Copy text to clipboard.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for browsers without clipboard API
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.position = "fixed"
    textArea.style.left = "-9999px"
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    try {
      document.execCommand("copy")
      document.body.removeChild(textArea)
      return true
    } catch {
      document.body.removeChild(textArea)
      return false
    }
  }
}

/**
 * Format entropy bits to human readable string.
 */
export function formatEntropy(entropy: number): string {
  return `${Math.round(entropy)} bits`
}