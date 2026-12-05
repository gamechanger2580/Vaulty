import { useState, useEffect } from "react"
import { LockClosedIcon, CheckCircleIcon } from "@heroicons/react/24/outline"
import { DocumentDuplicateIcon } from "@heroicons/react/24/solid"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { vaultService } from "@/services/api"
import { copyToClipboard } from "@/utils/crypto"
import { useToastNotification } from "@/hooks/useToastNotification"

interface DecryptModalProps {
  isOpen: boolean
  entryId: string
  onClose: () => void
  onDecrypted: (password: string) => void
}

export function DecryptModal({ isOpen, entryId, onClose, onDecrypted }: DecryptModalProps) {
  const [masterPassword, setMasterPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [decryptedPassword, setDecryptedPassword] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { success, error } = useToastNotification()

  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!masterPassword) return

    setLoading(true)
    try {
      const response = await vaultService.decrypt(entryId, masterPassword)
      setMasterPassword("")
      setDecryptedPassword(response.data.password)
      setShowPassword(true)
      onDecrypted(response.data.password)
      success("Password decrypted")
    } catch (err: any) {
      if (err.response?.status === 401) {
        error("Incorrect master password. Please try again.")
      } else {
        error(err.response?.data?.detail || err.message || "Decryption failed")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCopyDecrypted = async () => {
    if (!decryptedPassword) return
    await copyToClipboard(decryptedPassword)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleShowPassword = () => setShowPassword((prev) => !prev)

  useEffect(() => {
    if (!isOpen) {
      setMasterPassword("")
      setShowPassword(false)
      setDecryptedPassword(null)
    }
  }, [isOpen])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Unlock Password" size="lg">
      <div className="space-y-5">
        {showPassword && decryptedPassword ? (
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-vault-frost">Password Decrypted</h3>
            <p className="text-sm text-vault-mutedDark">
              Your password has been decrypted securely.
            </p>
            <div className="w-full">
              <div className="relative mb-4">
                <div className="font-mono text-lg bg-vault-void dark:bg-vault-steel p-4 rounded-lg border border-green-200 dark:border-green-800 break-all text-vault-frost">
                  {showPassword ? decryptedPassword : "••••••••••••••••"}
                </div>
                <button
                  onClick={handleShowPassword}
                  className="absolute right-3 top-3 text-xs text-electric hover:text-electric-hover dark:text-electric-dark dark:hover:text-electric-light"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <Button
                  type="button"
                  onClick={handleCopyDecrypted}
                  className="flex-1"
                  disabled={copied}
                >
                  {copied ? (
                    <>
                      <CheckCircleIcon className="h-4 w-4" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <DocumentDuplicateIcon className="h-4 w-4" aria-hidden="true" />
                      Copy Password
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setDecryptedPassword(null)
                    setMasterPassword("")
                    setShowPassword(false)
                  }}
                >
                  Decrypt Another
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-vault-steel dark:bg-vault-steel/80 rounded-full flex items-center justify-center mx-auto mb-4">
                <LockClosedIcon className="h-8 w-8 text-primary" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-vault-frost">Unlock Your Password</h3>
              <p className="text-sm text-vault-mutedDark">
                Enter your master password to decrypt this entry.
              </p>
            </div>

            <form onSubmit={handleDecrypt} className="space-y-4">
              <Input
                id="decrypt-master-password"
                type={showPassword ? "text" : "password"}
                label="Master Password"
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                placeholder="Enter your master password"
                helperText="Used to verify your master password and decrypt this entry"
                className="py-3 text-base"
                required
              />

              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-vault-mutedDark">
                  Used only to verify and decrypt
                </span>
              </div>

              <Button type="submit" disabled={loading} className="w-full bg-electric text-vault-void hover:bg-electric-hover py-3 px-6 rounded-lg shadow-lg shadow-electric/30 dark:shadow-electric/40 text-sm font-medium transition-all active:scale-[0.98]">
                {loading ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 inline mr-2"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Decrypting...
                  </>
                ) : (
                  "Unlock Password"
                )}
              </Button>
            </form>
            </>
          )}
      </div>
    </Modal>
  )
}