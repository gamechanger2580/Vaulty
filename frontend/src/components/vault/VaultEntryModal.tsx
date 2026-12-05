import { useEffect, useState } from "react"
import type { VaultEntry } from "@/types"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"

interface VaultEntryModalProps {
  isOpen: boolean
  onClose: () => void
  entry?: VaultEntry | null
  onSave: (data: any) => void
}

export function VaultEntryModal({ isOpen, onClose, entry, onSave }: VaultEntryModalProps) {
  const createFormData = (currentEntry?: VaultEntry | null) => ({
    master_password: "",
    title: currentEntry?.title || "",
    username: currentEntry?.username || "",
    email: currentEntry?.email || "",
    password: "",
    url: currentEntry?.url || "",
    notes: currentEntry?.notes || "",
    category: currentEntry?.category || "",
    is_favorite: currentEntry?.is_favorite || false,
  })
  const [formData, setFormData] = useState(() => createFormData(entry))

  useEffect(() => {
    setFormData(isOpen ? createFormData(entry) : createFormData())
  }, [isOpen, entry])

  const handleInputChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={entry ? "Edit Entry" : "Add New Entry"} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            id="modal-master-password"
            type="password"
            label="Master Password"
            value={formData.master_password}
            onChange={(e) => handleInputChange("master_password", e.target.value)}
            placeholder="Required for encryption"
            helperText="Your master password is used to encrypt this entry"
            required
          />
          <Input
            id="modal-title"
            type="text"
            label="Title"
            value={formData.title}
            onChange={(e) => handleInputChange("title", e.target.value)}
            placeholder="e.g., GitHub, Bank of America"
            required
          />
          <Input
            id="modal-username"
            type="text"
            label="Username"
            value={formData.username}
            onChange={(e) => handleInputChange("username", e.target.value)}
            placeholder="Username or email"
          />
          <Input
            id="modal-email"
            type="email"
            label="Email"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            placeholder="Email address"
          />
          <Input
            id="modal-password"
            type="password"
            label="Service Password"
            value={formData.password}
            onChange={(e) => handleInputChange("password", e.target.value)}
            placeholder="The password to store"
            required
          />
          <Input
            id="modal-url"
            type="url"
            label="Website URL"
            value={formData.url}
            onChange={(e) => handleInputChange("url", e.target.value)}
            placeholder="https://example.com"
          />
        </div>

        <Input
          id="modal-category"
          type="text"
          label="Category"
          value={formData.category}
          onChange={(e) => handleInputChange("category", e.target.value)}
          placeholder="e.g., Banking, Social, Work"
        />

        <Input
          id="modal-notes"
          type="text"
          label="Notes"
          value={formData.notes}
          onChange={(e) => handleInputChange("notes", e.target.value)}
          placeholder="Additional notes (optional)"
        />

        <div className="flex items-center gap-2">
          <input
            id="modal-favorite"
            type="checkbox"
            checked={formData.is_favorite}
            onChange={(e) =>
              setFormData((previous) => ({
                ...previous,
                is_favorite: e.target.checked,
              }))
            }
            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="modal-favorite" className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            Mark as favorite
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {entry ? "Save Changes" : "Save Entry"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}