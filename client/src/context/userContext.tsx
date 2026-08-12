import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { API_BASE } from "../utils/config";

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
  const [user, setUser] = useState<User>();
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setUser(data.user);
      }
    } catch (error) {
      // Not logged in
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, { 
        method: "POST",
        credentials: "include" 
      });
      setUser(undefined);
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, isLoading, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  return useContext(UserContext);
};
