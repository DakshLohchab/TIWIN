import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { endpoints } from "../api/client.js";
import { disconnectSocket } from "../api/socket.js";

const AuthContext = createContext(null);

const previewUser = {
  _id: "preview-user",
  name: "Preview Member",
  email: "preview@sparklink.local",
  birthDate: "2000-01-01T00:00:00.000Z",
  age: 26,
  bio: "Exploring SparkLink in local preview mode.",
  interests: ["music", "travel", "food"],
  role: "admin",
  verification: { status: "verified", score: 1 },
  privacy: { visibility: "everyone", showAge: true, showDistance: true },
  matchPreferences: { minAge: 18, maxAge: 45, radiusKm: 50, interestedIn: ["everyone"] },
  photos: [{ url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80" }]
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("sparklink.token"));
  const [user, setUser] = useState(() => {
    const cached = localStorage.getItem("sparklink.user");
    return cached ? JSON.parse(cached) : null;
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    endpoints
      .me()
      .then(({ user: freshUser }) => setUser(freshUser))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (token) localStorage.setItem("sparklink.token", token);
    else localStorage.removeItem("sparklink.token");
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem("sparklink.user", JSON.stringify(user));
    else localStorage.removeItem("sparklink.user");
  }, [user]);

  function applyAuth(response) {
    setToken(response.token);
    setUser(response.user);
    return response;
  }

  function logout() {
    setToken(null);
    setUser(null);
    disconnectSocket();
  }

  const value = useMemo(
    () => ({
      token,
      user,
      setUser,
      loading,
      signup: (body) => endpoints.signup(body).then(applyAuth),
      login: (body) => endpoints.login(body).then(applyAuth),
      googleLogin: (idToken) => endpoints.googleLogin(idToken).then(applyAuth),
      phoneStart: endpoints.phoneStart,
      phoneVerify: (body) => endpoints.phoneVerify(body).then(applyAuth),
      previewLogin: () => {
        setToken("preview-token");
        setUser(previewUser);
      },
      logout
    }),
    [token, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
