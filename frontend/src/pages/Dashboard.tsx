import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { PlusIcon, LockClosedIcon, TagIcon } from "@heroicons/react/24/outline"
import { StarIcon } from "@heroicons/react/24/solid"
import { vaultService } from "@/services/api"
import { useAuthStore } from "@/store/authStore"
import { useVaultStore } from "@/store/vaultStore"
import { useToastNotification } from "@/hooks/useToastNotification"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { VaultEntryCard } from "@/components/vault/VaultEntryCard"
import { VaultEntryModal } from "@/components/vault/VaultEntryModal"

export default function DashboardPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const entries = useVaultStore((state) => state.entries)
  const loading = useVaultStore((state) => state.loading)
  const stats = useVaultStore((state) => state.stats)
  const setEntries = useVaultStore((state) => state.setEntries)
  const setStats = useVaultStore((state) => state.setStats)
  const setLoading = useVaultStore((state) => state.setLoading)
  const { error: showError } = useToastNotification()
  const navigate = useNavigate()
  const location = useLocation()

  const [filter, setFilter] = useState({
    search: "",
    category: "",
    favorite_only: false,
  })
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalEntries, setTotalEntries] = useState(0)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingEntry, setEditingEntry] = useState<any>(null)

  // Check auth
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login")
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const entryToEdit = location.state?.editEntry
    if (entryToEdit) {
      setEditingEntry(entryToEdit)
      setShowAddModal(true)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  // Load entries
  const loadEntries = async () => {
    setLoading(true)
    try {
      const response = await vaultService.list({
        page,
        page_size: 10,
        search: debouncedSearch,
        category: filter.category || null,
        favorite_only: filter.favorite_only,
      })
      const data = response.data
      setEntries(data.entries)
      setTotalEntries(data.total)
      setTotalPages(data.total_pages)
    } catch (err: any) {
      showError(err.message || "Failed to load entries")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(filter.search), 300)
    return () => window.clearTimeout(timeout)
  }, [filter.search])

  useEffect(() => {
    loadEntries()
  }, [page, debouncedSearch, filter.category, filter.favorite_only])

  useEffect(() => {
    vaultService
      .stats()
      .then((response) => setStats(response.data))
      .catch((err) => showError(err.message || "Failed to load vault summary"))
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this entry?")) return
    try {
      await vaultService.delete(id)
      loadEntries()
    } catch (err: any) {
      showError(err.message || "Failed to delete")
    }
  }

  const handleSave = async (data: any) => {
    try {
      if (editingEntry) {
        await vaultService.update(editingEntry.id, data)
      } else {
        await vaultService.create(data)
      }
      setShowAddModal(false)
      setEditingEntry(null)
      loadEntries()
    } catch (err: any) {
      showError(err.message || "Failed to save")
    }
  }

  // Get unique categories
  const categories = [...new Set(entries.map((e) => e.category).filter(Boolean))] as string[]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">
            Your secure space
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            My vault
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {totalEntries} {totalEntries === 1 ? "credential" : "credentials"} stored safely in one place.
          </p>
        </div>
        <Button onClick={() => { setEditingEntry(null); setShowAddModal(true); }} className="w-full sm:w-auto">
          <PlusIcon className="h-5 w-5" aria-hidden="true" />
          Add credential
        </Button>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Saved credentials" value={stats?.total_entries ?? totalEntries} icon={<LockClosedIcon className="h-5 w-5" />} />
        <StatCard title="Categories" value={stats?.categories ?? categories.length} icon={<TagIcon className="h-5 w-5" />} />
        <StatCard title="Favorites" value={stats?.favorite_entries ?? 0} icon={<StarIcon className="h-5 w-5" />} />
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search entries..."
            value={filter.search}
            onChange={(e) => { setFilter(prev => ({ ...prev, search: e.target.value })); setPage(1); }}
            className="input w-full pl-10"
          />
          <svg className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <select
          value={filter.category}
          onChange={(e) => { setFilter(prev => ({ ...prev, category: e.target.value || "" })); setPage(1); }}
          className="input w-full sm:w-auto sm:min-w-[180px]"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </select>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={filter.favorite_only}
            onChange={(e) => { setFilter(prev => ({ ...prev, favorite_only: e.target.checked })); setPage(1); }}
            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Favorites only</span>
        </label>
      </div>

      {/* Entries list */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2 mb-1"></div>
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/3"></div>
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          onAdd={() => setShowAddModal(true)}
          hasFilters={Boolean(filter.search || filter.category || filter.favorite_only)}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map((entry) => (
            <VaultEntryCard
              key={entry.id}
              entry={entry}
              onEdit={() => { setEditingEntry(entry); setShowAddModal(true); }}
              onDelete={() => handleDelete(entry.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      {/* Add/Edit Modal */}
      <VaultEntryModal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingEntry(null); }}
        entry={editingEntry}
        onSave={handleSave}
      />
    </div>
  )
}

function StatCard({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
          {icon}
        </div>
      </div>
    </Card>
  )
}

function EmptyState({ onAdd, hasFilters }: { onAdd: () => void; hasFilters: boolean }) {
  return (
    <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
        <LockClosedIcon className="h-7 w-7" />
      </span>
      <h3 className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">
        {hasFilters ? "No matching credentials" : "Your vault is ready for its first entry"}
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
        {hasFilters
          ? "Try changing the search or filters to find what you are looking for."
          : "Save a login to keep your important details organized and protected."}
      </p>
      {!hasFilters && (
        <Button onClick={onAdd} className="mt-6">
          <PlusIcon className="h-5 w-5" aria-hidden="true" />
          Add your first credential
        </Button>
      )}
    </div>
  )
}