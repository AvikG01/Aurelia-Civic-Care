import axios from "axios";

export const TOKEN_STORAGE_KEY = "token";

const BASE_URL =
  process.env.REACT_APP_BackEndHost || "http://localhost:5001";

const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;
let isHandlingUnauthorized = false;

/**
 * Register a callback invoked when the backend rejects or invalidates a token.
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/**
 * Synchronize the raw JWT Authorization header across apiClient and global axios.
 */
export function setAuthTokenHeader(token) {
  if (token) {
    apiClient.defaults.headers.common["Authorization"] = token;
    axios.defaults.headers.common["Authorization"] = token;
  } else {
    delete apiClient.defaults.headers.common["Authorization"];
    delete axios.defaults.headers.common["Authorization"];
  }
}

function triggerUnauthorized(hadToken) {
  if (!hadToken || isHandlingUnauthorized) return;
  isHandlingUnauthorized = true;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthTokenHeader(null);
    if (typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    } else if (window.location.pathname !== "/login") {
      window.location.replace("/login");
    }
  } finally {
    setTimeout(() => {
      isHandlingUnauthorized = false;
    }, 300);
  }
}

// Request interceptor: automatically attach raw JWT from localStorage
apiClient.interceptors.request.use(
  (config) => {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = token;
    } else if (config.headers && config.headers.Authorization) {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: detect HTTP 401 or server soft-auth failures (HTTP 200 + status: false)
apiClient.interceptors.response.use(
  (response) => {
    const url = response?.config?.url || "";
    const data = response?.data;
    const hadToken = Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));

    const isSoftAuthFailure =
      data &&
      typeof data === "object" &&
      data.status === false &&
      typeof data.msg === "string" &&
      /(no token|token is not valid|authorization denied)/i.test(data.msg);

    const isSessionCheckFailure =
      url.includes("/api/user/loggedIn") &&
      (data === false || (data && data.status === false));

    if (isSoftAuthFailure || isSessionCheckFailure) {
      triggerUnauthorized(hadToken);
    }

    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const hadToken = Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));

    // Do not treat invalid login credentials on POST /api/auth as a stale-session redirect
    const isLoginAttempt = url.endsWith("/api/auth") && error?.config?.method === "post";

    if (status === 401 && !isLoginAttempt) {
      triggerUnauthorized(hadToken);
    }

    return Promise.reject(error);
  },
);

export default apiClient;
