import {
    createContext,
    useEffect,
    useState,
} from "react";

import type { ReactNode } from "react";
import type { LoginInput, User } from "../types";

import {
    getErrorMessage,
    isUnauthorized,
    setCsrfToken,
} from "../services/api";
import { authService } from "../services/auth.service";

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string;
  login: (input: LoginInput) => Promise<User>;
  logout: () => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const currentUser =
          await authService.getCurrentUser();

        await authService.refreshCsrfToken();

        if (active) {
          setUser(currentUser);
        }
      } catch (error) {
        if (active) {
          setUser(null);
          setCsrfToken(null);

          if (!isUnauthorized(error)) {
            setError(getErrorMessage(error));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function login(input: LoginInput) {
    const currentUser = await authService.login(input);

    await authService.refreshCsrfToken();

    setUser(currentUser);
    setError("");

    return currentUser;
  }

  async function logout() {
    await authService.logout();
    setUser(null);
    setError("");
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, error, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}