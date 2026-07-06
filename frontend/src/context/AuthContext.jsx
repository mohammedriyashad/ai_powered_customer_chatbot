import React, { createContext, useState, useEffect, useContext } from "react";
import API from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const response = await API.get("/auth/me");
          setUser(response.data);
        } catch (error) {
          console.error("Session verification failed:", error);
          localStorage.removeItem("token");
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    fetchUser();
  }, [token]);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const response = await API.post("/auth/login", { username, password });
      const accessToken = response.data.access_token;
      localStorage.setItem("token", accessToken);
      setToken(accessToken);
      
      // Fetch user profile immediately
      const userProfile = await API.get("/auth/me");
      setUser(userProfile.data);
      setLoading(false);
      return userProfile.data;
    } catch (error) {
      setLoading(false);
      throw error.response?.data?.detail || "Login failed. Please verify credentials.";
    }
  };

  const register = async (username, email, password) => {
    setLoading(true);
    try {
      await API.post("/auth/register", { username, email, password });
      setLoading(false);
      // Auto login after registration
      return await login(username, password);
    } catch (error) {
      setLoading(false);
      throw error.response?.data?.detail || "Registration failed. Username/Email may already be in use.";
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
