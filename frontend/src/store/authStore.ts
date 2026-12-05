import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { User, AuthTokens } from "@/types";

if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("vaultly-auth-storage");
  } catch (storageError) {
    console.warn(
      "Could not clear a previously persisted Vaultly session.",
      storageError,
    );
  }
}

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, tokens: AuthTokens) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true,
      setAuth: (user, tokens) =>
        set({
          user,
          tokens,
          refreshToken: tokens.refresh_token,
          isAuthenticated: true,
          isLoading: false,
        }),
      clearAuth: () =>
        set({
          user: null,
          tokens: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        }),
      setLoading: (loading) => set({ isLoading: loading }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
    }),
    {
      name: "vaultly-session",
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    },
  ),
);
