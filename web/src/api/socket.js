import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

let socket;

export function getSocket(token = localStorage.getItem("sparklink.token")) {
  if (!token) return null;
  if (socket?.connected) return socket;
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket"]
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
