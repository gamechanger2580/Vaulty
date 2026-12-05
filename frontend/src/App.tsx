import { useEffect } from "react";
import axios from "axios";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import "./index.css";
import { Layout } from "@/components/layout/Layout";
import { ToastContainer } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { useToastNotification } from "@/hooks/useToastNotification";
import LoginPage from "@/pages/Login";
import RegisterPage from "@/pages/Register";
import DashboardPage from "@/pages/Dashboard";
import OverviewPage from "@/pages/Overview";
import GeneratorPage from "@/pages/Generator";
import SettingsPage from "@/pages/Settings";
import CategoriesPage from "@/pages/Categories";
import { authService } from "@/services/api";
import { useAuthStore } from "@/store/authStore";

const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", Component: OverviewPage },
      { path: "vault", Component: DashboardPage },
      { path: "generator", Component: GeneratorPage },
      { path: "settings", Component: SettingsPage },
      { path: "categories", Component: CategoriesPage },
    ],
  },
  {
    path: "/login",
    Component: LoginPage,
  },
  {
    path: "/register",
    Component: RegisterPage,
  },
  {
    path: "/auth/callback",
    Component: () => null,
  },
]);

let sessionRestore: Promise<void> | null = null;

function restoreSession(showError: (message: string) => void) {
  if (!sessionRestore) {
    sessionRestore = (async () => {
      const { refreshToken, user, setAuth, clearAuth, setLoading } =
        useAuthStore.getState();

      if (!refreshToken) {
        setLoading(false);
        return;
      }

      if (!user) {
        clearAuth();
        return;
      }

      try {
        const { data: tokens } = await authService.refresh(refreshToken);
        setAuth(user, tokens);
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          clearAuth();
          return;
        }

        console.error("Could not verify the saved Vaultly session.", error);
        setLoading(false);
        showError(
          "Could not restore your session. Check your connection and reload to try again.",
        );
      }
    })();
  }

  return sessionRestore;
}

function App() {
  const { toasts, removeToast } = useToast();
  const { error: showError } = useToastNotification();
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    void restoreSession(showError);
  }, [showError]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const verifySession = () => {
      if (document.visibilityState !== "visible") return;

      void authService.getMe().catch((error: unknown) => {
        if (useAuthStore.getState().isAuthenticated) {
          console.error("Could not verify the active Vaultly session.", error);
        }
      });
    };

    document.addEventListener("visibilitychange", verifySession);
    const intervalId = window.setInterval(verifySession, 60_000);

    return () => {
      document.removeEventListener("visibilitychange", verifySession);
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300"
        role="status"
      >
        Restoring your session...
      </main>
    );
  }

  return (
    <>
      <RouterProvider router={router} />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  );
}

export default App;
