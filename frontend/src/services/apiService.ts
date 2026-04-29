// apiService.ts — Spring Boot backend ke saath baat karne ka ek hi rasta
import axios from "axios";

// ─── Axios instance ───────────────────────────────────────────────────────────
// In dev: "/" (proxied by Vite)
// In prod (Vercel): set VITE_API_URL=https://your-backend.onrender.com
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/",
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

// ─── Request interceptor — JWT token auto-attach ─────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("jwt_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — 401 auto-logout ──────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("jwt_token");
      localStorage.removeItem("auth_user");
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

// ─── Backend envelope — every response is ApiResponse<T> ─────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
  errorCode: string | null;
}

// ─── Domain types ─────────────────────────────────────────────────────────────

export interface AuthResponse {
  token: string;
  userId: string;
  username: string;
  email: string;
  expiresIn: number;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ExecutePayload {
  code: string;
  language: string;
  roomId?: string;
  stdin?: string;
}

export interface ExecutionResult {
  output: string;
  error: string;
  executionTimeMs: number;
  success: boolean;
  exitCode: number;
  language: string;
}

export interface Room {
  id: string;
  name: string;
  createdByUserId: string;
  maxParticipants: number;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const authApi = {
  register: (payload: RegisterPayload) =>
    api.post<ApiResponse<AuthResponse>>("/api/auth/register", payload),

  login: (payload: LoginPayload) =>
    api.post<ApiResponse<AuthResponse>>("/api/auth/login", payload),

  logout: () =>
    api.post<ApiResponse<null>>("/api/auth/logout"),

  me: () =>
    api.get<ApiResponse<UserProfile>>("/api/auth/me"),
};

// ─── Code execution API ───────────────────────────────────────────────────────

export const executionApi = {
  execute: (payload: ExecutePayload) =>
    api.post<ApiResponse<ExecutionResult>>("/api/execute", payload),
};

// ─── Rooms API ────────────────────────────────────────────────────────────────

export const roomsApi = {
  getAll: () =>
    api.get<ApiResponse<Room[]>>("/api/rooms"),

  create: (name: string) =>
    api.post<ApiResponse<Room>>("/api/rooms", { name }),

  join: (roomId: string) =>
    api.post<ApiResponse<Room>>("/api/rooms/join", { roomId }),

  delete: (roomId: string) =>
    api.delete<ApiResponse<null>>(`/api/rooms/${roomId}`),
};

export default api;
