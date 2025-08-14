import { apiRequest } from "./queryClient";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin?: boolean;
  emailVerified?: boolean;
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<{ user: User }> {
    const response = await apiRequest("POST", "/api/auth/login", credentials);
    return response.json();
  },

  async register(userData: RegisterData): Promise<{ user: User }> {
    const response = await apiRequest("POST", "/api/auth/register", userData);
    return response.json();
  },

  async logout(): Promise<void> {
    await apiRequest("POST", "/api/auth/logout");
  },

  async getCurrentUser(): Promise<{ user: User } | null> {
    try {
      const response = await apiRequest("GET", "/api/auth/me");
      return response.json();
    } catch (error: any) {
      if (error.message?.includes("401")) {
        return null;
      }
      throw error;
    }
  },
};
