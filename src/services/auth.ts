import { api } from "./api";
import type { Role, Shop, User } from "@/types";

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export async function loginRequest(identifier: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/login", { identifier, password });
  return data;
}

export interface RegisterPayload {
  full_name: string;
  mobile: string;
  email: string;
  password: string;
  role: Role;
  shop?: Shop | null;
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/register", {
    ...payload,
    terms: true,
  });
  return data;
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/api/auth/me");
  return data;
}

export async function updateProfile(body: { full_name?: string; shop?: Shop }): Promise<User> {
  const { data } = await api.put<User>("/api/auth/me", body);
  return data;
}

export async function changePassword(current_password: string, new_password: string): Promise<void> {
  await api.put("/api/auth/password", { current_password, new_password });
}

export async function logoutRequest(): Promise<void> {
  try {
    await api.post("/api/auth/logout");
  } catch {
    // token may already be invalid; ignore network/auth errors on logout
  }
}
