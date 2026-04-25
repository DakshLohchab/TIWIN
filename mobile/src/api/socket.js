import { io } from "socket.io-client";
import { getToken } from "./client";

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || "http://10.0.2.2:4000";
let socket;

export async function getSocket() {
  const token = await getToken();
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
