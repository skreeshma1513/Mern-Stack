export const getAuthToken = () => {
  return sessionStorage.getItem("token");
};

export const saveAuthToken = (token) => {
  sessionStorage.setItem("token", token);
  localStorage.removeItem("token");
};

export const clearAuthToken = () => {
  sessionStorage.removeItem("token");
  localStorage.removeItem("token");
};

const getTokenPayload = () => {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload;
  } catch {
    return null;
  }
};

export const getTokenRole = () => getTokenPayload()?.role || "legacy";

export const getTokenUserId = () => getTokenPayload()?.id || null;

export const isManager = () => {
  const role = getTokenRole();
  return role === "manager" || role === "admin" || role === "legacy";
};
