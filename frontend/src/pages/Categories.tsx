import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { VaultEntryCard } from "@/components/vault/VaultEntryCard"
import { vaultService } from "@/services/api"
import { useAuthStore } from "@/store/authStore"
import { useVaultStore } from "@/store/vaultStore"
import { useToastNotification } from "@/hooks/useToastNotification"
import { TagIcon } from "@heroicons/react/24/outline"

export default function CategoriesPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const entries = useVaultStore((state) => state.entries)
  const loading = useVaultStore((state) => state.loading)
  const setEntries = useVaultStore((state) => state.setEntries)
  const setLoading = useVaultStore((state) => state.setLoading)
  const { error: showError } = useToastNotification()
  const navigate = useNavigate()

  const [filter, setFilter] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")

  // Filter entries by selected category or search
  const visibleEntries = entries.filter(
    (entry) =>
      (!selectedCategory || entry.category === selectedCategory) &&
      entry.title.toLowerCase().includes(filter.toLowerCase()),
  )

  // Get unique categories with counts
  const categoryCounts = entries.reduce<Record<string, number>>(
    (acc, entry) => {
      const cat = entry.category || "Uncategorized"
      acc[cat] = (acc[cat] || 0) + 1
      return acc
    },
    {},
  )

  const categories = Object.keys(categoryCounts)

  // Load entries from the vault store (already loaded by Dashboard useEffect,
  // but reload here in case user navigates directly)
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const response = await vaultService.list({ page: 1, page_size: 100 })
        setEntries(response.data.entries)
      } catch (err: any) {
        showError(err.message || "Failed to load entries")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [setEntries, setLoading, showError])

  if (!isAuthenticated) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">
            Find it faster
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Categories
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Browse credentials by the way you organize your life.
          </p>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {entries.length} credentials loaded
        </p>
      </div>

      {/* Category filter chips */}
      <div className="card flex flex-wrap gap-2 p-3">
        <button
          onClick={() => setSelectedCategory("")}
          aria-pressed={!selectedCategory}
          className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
            !selectedCategory
              ? "bg-primary-600 text-white"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          All <span className="ml-1 opacity-70">{entries.length}</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat === selectedCategory ? "" : cat)}
            aria-pressed={selectedCategory === cat}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              selectedCategory === cat
                ? "bg-primary-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <TagIcon className="h-4 w-4" aria-hidden="true" />
            {cat}
            <span className="ml-1 opacity-60">{categoryCounts[cat]}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <input
          type="text"
          placeholder="Search within category..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input w-full pl-10"
        />
        <svg
          className="absolute left-3 top-3.5 h-5 w-5 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {/* Entries grid */}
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
      ) : visibleEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <TagIcon className="h-7 w-7" />
          </span>
          <h3 className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">
            No entries found
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
            {selectedCategory
              ? `No entries in "${selectedCategory}" category`
              : "Add your first entry to organize by category"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleEntries.map((entry) => (
            <VaultEntryCard
              key={entry.id}
              entry={entry}
              onEdit={() => {
                navigate("/vault", { state: { editEntry: entry } })
              }}
              onDelete={() => {
                if (
                  window.confirm("Are you sure you want to delete this entry?")
                ) {
                  vaultService
                    .delete(entry.id)
                    .then(() => setEntries(entries.filter((e) => e.id !== entry.id)))
                    .catch((err) => showError(err.message || "Failed to delete entry"))
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}