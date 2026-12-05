import { create } from "zustand"
import type { Toast } from "@/types"

interface ToastState {
  toasts: Toast[]
  addToast: (message: string, type?: Toast["type"]) => string
  removeToast: (id: string) => void
  clearAll: () => void
}

let toastId = 0

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  addToast: (message, type = "success") => {
    const id = `toast-${++toastId}`
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }))
    return id
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearAll: () => set({ toasts: [] }),
}))

export function useToastNotification() {
  const { addToast } = useToast()
  return {
    success: (msg: string) => addToast(msg, "success"),
    error: (msg: string) => addToast(msg, "error"),
    warning: (msg: string) => addToast(msg, "warning"),
    info: (msg: string) => addToast(msg, "info"),
  }
}