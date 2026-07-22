import { api } from "@/lib/api/client";
import { UserResponse } from "@/types/api";

export const GoogleAuthService = {
  async login(credential: string) {
    const response = await api.post<{
      access_token: string;
      refresh_token?: string;
      token_type: string;
      user: UserResponse;
    }>("/auth/google/login", { credential });
    return response.data;
  }
};
