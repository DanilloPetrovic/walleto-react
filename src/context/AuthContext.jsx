import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import api from "../api/axiosConfig";

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = "walleto_token";
const USER_STORAGE_KEY = "walleto_user";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    setToken(nextToken || null);
    setUser(nextUser || null);
  }, []);

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await api.get("/auth/me", {
          headers: { Authorization: `Bearer ${savedToken}` },
        });
        const fetchedUser = res.data?.user || res.data;
        if (active && fetchedUser) {
          persistSession(savedToken, fetchedUser);
        }
      } catch (err) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          if (active) persistSession(null, null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, [persistSession]);

  const register = useCallback(async (payload) => {
    const res = await api.post("/auth/register", payload);
    return res.data;
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await api.post("/auth/login", credentials);
      const nextToken = res.data?.token || res.data?.accessToken;
      const nextUser = res.data?.user;
      persistSession(nextToken, nextUser);
      return res.data;
    },
    [persistSession],
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        loading,
        register,
        login,
        logout,
        setUser: (nextUser) => persistSession(token, nextUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
