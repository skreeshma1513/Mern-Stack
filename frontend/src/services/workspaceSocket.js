import { io } from "socket.io-client";
import API from "./api";
import { getAuthToken } from "../utils/auth";

export const connectWorkspaceSocket = () => {
  const token = getAuthToken();
  if (!token) return null;

  const socketUrl = (API.defaults.baseURL || "").replace(/\/api\/?$/, "");
  return io(socketUrl, { auth: { token } });
};
