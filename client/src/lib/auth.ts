// Helper to manage JWT token
export const AUTH_TOKEN_KEY = "attendance_auth_token";

export const getAuthToken = () => {
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

export const setAuthToken = (token: string) => {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
};

export const removeAuthToken = () => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
};

// Helper to add auth header to requests
export const getAuthHeaders = () => {
  const token = getAuthToken();
  return token ? { "Authorization": `Bearer ${token}` } : {};
};
