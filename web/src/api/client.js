const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export async function api(path, options = {}) {
  const token = options.token || localStorage.getItem("sparklink.token");
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    body: isFormData ? options.body : (options.body ? JSON.stringify(options.body) : undefined)
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : null;
  if (!response.ok) {
    throw new Error(data?.error?.message || "Request failed");
  }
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
  updatePrivacy: (body) => api("/profile/privacy", { method: "PATCH", body }),
  uploadPhoto: (file) => {
    const formData = new FormData();
    formData.append("photo", file);
    return api("/profile/photos", { method: "POST", body: formData });
  },
  removePhoto: (photoUrl) => api("/profile/photos", { method: "DELETE", body: { photoUrl } }),
  verifySelfie: (selfieUrl) => api("/profile/verify/selfie", { method: "POST", body: { selfieUrl } }),
  swipe: (targetUserId, direction) => api("/matches/swipe", { method: "POST", body: { targetUserId, direction } }),
  matches: () => api("/matches"),
  messages: (matchId) => api(`/messages/matches/${matchId}`),
  sendMessage: (matchId, body) => api(`/messages/matches/${matchId}`, { method: "POST", body }),
  report: (body) => api("/reports", { method: "POST", body }),
  randomActive: () => api("/random/active"),
  randomReveal: (sessionId) => api(`/random/${sessionId}/reveal`, { method: "POST" }),
  randomSkip: (sessionId) => api(`/random/${sessionId}/skip`, { method: "POST" }),
  adminDashboard: () => api("/admin/dashboard"),
  adminUsers: () => api("/admin/users"),
  adminReports: () => api("/admin/reports"),
  adminUserStatus: (userId, status) => api(`/admin/users/${userId}/status`, { method: "PATCH", body: { status } }),
  adminResolveReport: (reportId, body) => api(`/admin/reports/${reportId}`, { method: "PATCH", body })
};
