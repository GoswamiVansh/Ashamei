import { apiFetch } from '../utils/apiFetch';
import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { API_BASE } from "../utils/config";
import { toast } from 'react-hot-toast';

export type User = {
  _id: string;
  email: string;
  fullname: string;
  picture: string;
  role: "user" | "admin";
};

const UserContext = createContext<{
  user?: User;
  setUser: React.Dispatch<React.SetStateAction<User | undefined>>;
  isLoading: boolean;
  logout: () => void;
}>({
  setUser: () => {},
  isLoading: true,
  logout: () => {},
});

export const ContextProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUserState] = useState<User>();
  const [isLoading, setIsLoading] = useState(true);
  const authGeneration = useRef(0);

  // A completed login, logout, or password reset takes precedence over an
  // earlier session lookup, even when that lookup arrives late.
  const setUser = useCallback<React.Dispatch<React.SetStateAction<User | undefined>>>((value) => {
    authGeneration.current += 1;
    setUserState(value);
    setIsLoading(false);
  }, []);

  const logout = async () => {
    try {
      const response = await apiFetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include"
      });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      setUser(undefined);
    } catch (error) {
      console.error("Logout error", error);
      toast.error('Could not sign out. Please try again.');
    }
  };

  useEffect(() => {
    let active = true;
    const requestGeneration = authGeneration.current;
    const fetchUser = async () => {
      try {
        const response = await apiFetch(`${API_BASE}/auth/session`, { credentials: "include" });
        const data = await response.json();
        if (active && requestGeneration === authGeneration.current && response.ok && data.success) {
          setUserState(data.user || undefined);
        }
      } catch {
        // An unavailable session lookup leaves the visitor signed out.
      } finally {
        if (active && requestGeneration === authGeneration.current) setIsLoading(false);
      }
    };
    void fetchUser();
    const expired = () => setUser(undefined);
    window.addEventListener("auth:expired", expired);
    return () => {
      active = false;
      window.removeEventListener("auth:expired", expired);
    };
  }, [setUser]);

  return (
    <UserContext.Provider value={{ user, setUser, isLoading, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  return useContext(UserContext);
};
