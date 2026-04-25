import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:4000/api";

let memoryToken = null;

export async function setToken(token) {
  memoryToken = token;
  if (token) await AsyncStorage.setItem("sparklink.token", token);
  else await AsyncStorage.removeItem("sparklink.token");
}

export async function getToken() {
  if (memoryToken) return memoryToken;
  memoryToken = await AsyncStorage.getItem("sparklink.token");
  return memoryToken;
}

export async function api(path, options = {}) {
  const token = options.token || (await getToken());
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error?.message || "Request failed");
  return data;
}

export const endpoints = {
  signup: (body) => api("/auth/signup", { method: "POST", body }),
  login: (body) => api("/auth/login", { method: "POST", body }),
  googleLogin: (idToken) => api("/auth/google", { method: "POST", body: { idToken } }),
  phoneStart: (phone) => api("/auth/phone/start", { method: "POST", body: { phone } }),
  phoneVerify: (body) => api("/auth/phone/verify", { method: "POST", body }),
  me: () => api("/auth/me"),
  discover: () => api("/profile/discover?limit=12"),
  updateProfile: (body) => api("/profile/me", { method: "PUT", body }),
  verifySelfie: (selfieUrl) => api("/profile/verify/selfie", { method: "POST", body: { selfieUrl } }),
  swipe: (targetUserId, direction) => api("/matches/swipe", { method: "POST", body: { targetUserId, direction } }),
  matches: () => api("/matches"),
  messages: (matchId) => api(`/messages/matches/${matchId}`),
  sendMessage: (matchId, body) => api(`/messages/matches/${matchId}`, { method: "POST", body }),
  adminDashboard: () => api("/admin/dashboard")
};
