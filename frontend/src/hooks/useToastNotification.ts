import { useCallback } from "react"
import { useToast } from "./useToast"

export function useToastNotification() {
  const addToast = useToast((state) => state.addToast)
  return {
    success: useCallback((message: string) => addToast(message, "success"), [addToast]),
    error: useCallback((message: string) => addToast(message, "error"), [addToast]),
    warning: useCallback((message: string) => addToast(message, "warning"), [addToast]),
    info: useCallback((message: string) => addToast(message, "info"), [addToast]),
  }
}