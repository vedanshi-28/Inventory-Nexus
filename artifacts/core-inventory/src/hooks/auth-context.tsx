import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";
import { useGetMe, login as apiLogin, signup as apiSignup, type LoginRequest, type SignupRequest, type User } from "@workspace/api-client-react";

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  signup: (data: SignupRequest) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("core_inventory_token"));
  const [, setLocation] = useLocation();

  const { data: user, isLoading: isUserLoading, isError, refetch } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("core_inventory_token");
      setToken(null);
      setLocation("/login");
    }
  }, [isError]);

  const login = async (data: LoginRequest) => {
    const res = await apiLogin(data);
    localStorage.setItem("core_inventory_token", res.token);
    setToken(res.token);
    await refetch();
    setLocation("/dashboard");
  };

  const signup = async (data: SignupRequest) => {
    const res = await apiSignup(data);
    localStorage.setItem("core_inventory_token", res.token);
    setToken(res.token);
    await refetch();
    setLocation("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("core_inventory_token");
    setToken(null);
    setLocation("/login");
  };

  const isLoading = !!token && isUserLoading;

  return (
    <AuthContext.Provider value={{ user: user || null, token, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
