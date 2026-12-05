import {
  DocumentDuplicateIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowTopRightOnSquareIcon,
  PencilIcon,
  KeyIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

import {
  StarIcon as StarFilledIcon,
} from "@heroicons/react/24/solid";
import type { VaultEntry } from "@/types"
import { copyToClipboard } from "@/utils/crypto"
import { useToastNotification } from "@/hooks/useToastNotification"
import { useState } from "react"
import { DecryptModal } from "@/components/vault/DecryptModal"

interface VaultEntryCardProps {
  entry: VaultEntry
  onEdit: () => void
  onDelete: () => void
}

export function VaultEntryCard({ entry, onEdit, onDelete }: VaultEntryCardProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showDecryptModal, setShowDecryptModal] = useState(false)
  const [decryptedPassword, setDecryptedPassword] = useState<string | null>(null)
  const { success } = useToastNotification()

  const handleCopyPassword = async () => {
    if (!decryptedPassword) {
      setShowDecryptModal(true)
      return
    }
    await copyToClipboard(decryptedPassword)
    setCopied(true)
    success("Copied")
    setTimeout(() => setCopied(false), 2000)
  }

  const handleTogglePassword = () => {
    if (showPassword) {
      setShowPassword(false)
      setDecryptedPassword(null)
    } else if (decryptedPassword) {
      setShowPassword(true)
    } else {
      setShowDecryptModal(true)
    }
  }

  return (
    <div className="card-hover group relative p-6">
      <div className="flex justify-between items-start mb-4">
        <span className="badge badge-primary">
          {entry.category || "General"}
        </span>
        {entry.is_favorite && (
          <span className="p-1 text-amber-500" aria-label="Favorite">
            <StarFilledIcon className="h-5 w-5" />
          </span>
        )}
      </div>

      <h3 className="mb-2 truncate text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
        {entry.title}
      </h3>

      {entry.username && (
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">Username</span>
          <span className="font-mono truncate max-w-[180px]">{entry.username}</span>
        </div>
      )}

      {entry.email && (
        <div className="mb-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">Email</span>
          <span className="truncate max-w-[180px]">{entry.email}</span>
        </div>
      )}

      {/* Password reveal area */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handleTogglePassword}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary-700 dark:hover:bg-slate-800 dark:hover:text-primary-300"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
          <div className="flex min-h-[44px] flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800/70">
            {showPassword && decryptedPassword ? (
              <span className="break-all text-primary-800 dark:text-primary-200">{decryptedPassword}</span>
            ) : (
              <span className="tracking-[0.2em] text-slate-400 dark:text-slate-500">••••••••</span>
            )}
          </div>
          <button
            onClick={handleCopyPassword}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary-700 dark:hover:bg-slate-800 dark:hover:text-primary-300"
            aria-label="Copy to clipboard"
          >
            {copied ? (
              <span className="text-success h-5 w-5">✓</span>
            ) : (
              <DocumentDuplicateIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {entry.url && (
        <div className="mb-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <ArrowTopRightOnSquareIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <a href={entry.url} target="_blank" rel="noopener noreferrer" className="block max-w-[180px] cursor-pointer truncate text-primary-700 hover:underline dark:text-primary-300">
            {entry.url}
          </a>
        </div>
      )}

      {entry.notes && (
        <p className="mb-3 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{entry.notes}</p>
      )}

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
        <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-500">
          <KeyIcon className="h-3 w-3" aria-hidden="true" />
          Updated {new Date(entry.updated_at).toLocaleDateString()}
        </span>
        <div className="flex gap-1">
          <button onClick={onEdit} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary-700 dark:hover:bg-slate-800 dark:hover:text-primary-300" aria-label="Edit entry">
            <PencilIcon className="h-4 w-4" />
          </button>
          <button onClick={onDelete} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30 dark:hover:text-rose-300" aria-label="Delete entry">
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
      <DecryptModal
        isOpen={showDecryptModal}
        entryId={entry.id}
        onClose={() => {
          setShowDecryptModal(false)
          setShowPassword(false)
          setDecryptedPassword(null)
        }}
        onDecrypted={(password) => {
          setDecryptedPassword(password)
          setShowPassword(true)
        }}
      />
    </div>
  )
}