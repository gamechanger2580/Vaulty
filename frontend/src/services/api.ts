import axios, { type AxiosInstance } from "axios";
import { useAuthStore } from "@/store/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? "";

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - attach auth token
api.interceptors.request.use((config) => {
  const { tokens } = useAuthStore.getState();
  if (tokens?.access_token) {
    config.headers.Authorization = `Bearer ${tokens.access_token}`;
  }
  return config;
});

// Response interceptor - handle 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { tokens, clearAuth } = useAuthStore.getState();
    const originalRequest = error.config;
    const isAuthenticationError =
      error.response?.status === 401 &&
      Boolean(error.response.headers?.["www-authenticate"]);
    const isRefreshRequest = originalRequest?.url?.includes("/auth/refresh");

    if (isAuthenticationError && tokens?.refresh_token && !isRefreshRequest) {
      if (originalRequest && !originalRequest._retry) {
        originalRequest._retry = true;
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refresh_token: tokens.refresh_token,
          });
          const newTokens = response.data as {
            access_token: string;
            refresh_token: string;
            token_type: string;
            expires_in: number;
          };
          const { setAuth } = useAuthStore.getState();
          const { user } = useAuthStore.getState();
          if (user) {
            setAuth(user, newTokens);
          }
          originalRequest.headers.Authorization = `Bearer ${newTokens.access_token}`;
          return api(originalRequest);
        } catch (refreshError) {
          clearAuth();
          window.location.href = "/login";
          return Promise.reject(refreshError);
        }
      }
    }

    if (isAuthenticationError && !isRefreshRequest) {
      clearAuth();
    }
    return Promise.reject(error);
  },
);

export const authService = {
  register: (email: string, password: string) =>
    api.post("/auth/register", { email, password }),
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  refresh: (refreshToken: string) =>
    api.post("/auth/refresh", { refresh_token: refreshToken }),
  logout: () => api.post("/auth/logout"),
  getMe: () => api.get("/auth/me"),
};

export const vaultService = {
  list: (params?: {
    page?: number;
    page_size?: number;
    search?: string;
    category?: string | null;
    favorite_only?: boolean;
  }) => api.get("/vault", { params }),
  create: (data: any) => api.post("/vault", data),
  get: (id: string) => api.get(`/vault/${id}`),
  update: (id: string, data: any) => api.patch(`/vault/${id}`, data),
  delete: (id: string) => api.delete(`/vault/${id}`),
  stats: () => api.get("/vault/stats"),
  decrypt: (id: string, masterPassword: string) =>
    api.post(`/vault/${id}/decrypt`, { master_password: masterPassword }),
  downloadExport: (masterPassword: string) =>
    api.post(
      "/vault/export",
      { master_password: masterPassword },
      { responseType: "blob" },
    ),
};

export const generatorService = {
  generate: (options: any) => api.post("/generator/generate", options),
  strength: (password: string) => api.post("/generator/strength", { password }),
  presets: () => api.get("/generator/presets"),
};
