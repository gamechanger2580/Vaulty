export interface User {
  id: string
  email: string
  created_at: string
}

export interface VaultEntry {
  id: string
  title: string
  username?: string | null
  email?: string | null
  password_encrypted: string
  url?: string | null
  notes?: string | null
  category?: string | null
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export interface VaultEntryCreate {
  master_password: string
  title: string
  username?: string
  email?: string
  password: string
  url?: string
  notes?: string
  category?: string
  is_favorite?: boolean
}

export interface VaultEntryUpdate {
  title?: string
  username?: string
  email?: string
  password?: string
  master_password?: string
  url?: string
  notes?: string
  category?: string
  is_favorite?: boolean
}

export interface VaultStats {
  total_entries: number
  favorite_entries: number
  categories: number
  entries_by_category: Record<string, number>
}

export interface GeneratorOptions {
  length: number
  use_uppercase: boolean
  use_lowercase: boolean
  use_numbers: boolean
  use_symbols: boolean
  exclude_similar?: boolean
  exclude_ambiguous?: boolean
}

export interface GeneratedPassword {
  password: string
  entropy_bits: number
  strength: string
}

export interface StrengthResponse {
  password: string
  entropy_bits: number
  strength_label: string
  color_class: string
  suggestions: string[]
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface Toast {
  id: string
  message: string
  type: "success" | "error" | "warning" | "info"
}

export interface FilterState {
  search: string
  category: string | null
  favorite_only: boolean
}