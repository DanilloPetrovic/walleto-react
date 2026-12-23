import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { getCurrentUser, loginUser, registerUser } from "../api/authApi";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() =>
    localStorage.getItem("walleto_token"),
  );
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("walleto_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(
    Boolean(localStorage.getItem("walleto_token")),
  );

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem("walleto_token")) {
      setLoading(false);
      return;
    }
    try {
      const me = await getCurrentUser();
      setUser((prev) => {
        const merged = { ...prev, ...me };
        localStorage.setItem("walleto_user", JSON.stringify(merged));
        return merged;
      });
    } catch {
      setLoading(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    localStorage.setItem("walleto_token", data.token);
    localStorage.setItem("walleto_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const created = await registerUser(payload);
    localStorage.setItem("walleto_pending_email", payload.email);
    return created;
  };

  const markEmailVerified = (email) => {
    setUser((prev) => {
      if (!prev || prev.email !== email) return prev;
      const updated = { ...prev, isEmailVerified: true };
      localStorage.setItem("walleto_user", JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    localStorage.removeItem("walleto_token");
    localStorage.removeItem("walleto_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshMe,
        markEmailVerified,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
