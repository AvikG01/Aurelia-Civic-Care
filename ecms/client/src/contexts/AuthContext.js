import React, {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from "react";
import GridLoader from "react-spinners/GridLoader";
import apiClient, {
  TOKEN_STORAGE_KEY,
  registerUnauthorizedHandler,
  setAuthTokenHeader,
} from "services/apiClient";

const AuthContext = createContext();

export const ROLE_DASHBOARDS = {
  admin: "/admin/dashboard",
  caregiver: "/caregiver/dashboard",
  client: "/client/dashboard",
};

export function getDashboardPathForRole(role) {
  return ROLE_DASHBOARDS[role] || "/";
}

export const useAuth = () => useContext(AuthContext);

function AuthContextProvider({ children }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userDetail, setUserDetail] = useState({});

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthTokenHeader(null);
    setLoggedIn(false);
    setUserDetail({});
  }, []);

  const getLoggedIn = useCallback(async () => {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      clearSession();
      return null;
    }

    setAuthTokenHeader(token);

    try {
      const loggedInRes = await apiClient.get("/api/user/loggedIn");
      if (loggedInRes.data !== true) {
        clearSession();
        return null;
      }

      const userRes = await apiClient.get("/api/auth/user");
      const user = userRes?.data;
      if (user && user._id && user.role && ROLE_DASHBOARDS[user.role]) {
        setLoggedIn(true);
        setUserDetail(user);
        return user;
      }

      clearSession();
      return null;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  const login = useCallback(
    async (rawEmail, password) => {
      const normalizedEmail = String(rawEmail || "")
        .toLowerCase()
        .replace(/ /g, "");

      const { data } = await apiClient.post("/api/auth", {
        email: normalizedEmail,
        password,
      });

      if (!data?.auth || !data?.token) {
        throw new Error(data?.msg || "Authentication failed.");
      }

      window.localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      setAuthTokenHeader(data.token);

      const user = await getLoggedIn();
      if (!user || !ROLE_DASHBOARDS[user.role]) {
        clearSession();
        throw new Error("Unable to verify user role profile.");
      }

      return user;
    },
    [clearSession, getLoggedIn],
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
      if (
        window.location.pathname !== "/login" &&
        window.location.pathname !== "/"
      ) {
        window.location.replace("/login");
      }
    });
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      await getLoggedIn();
      if (active) {
        setIsLoading(false);
      }
    }
    bootstrapSession();
    return () => {
      active = false;
    };
  }, [getLoggedIn]);

  if (isLoading) {
    return (
      <div
        style={{
          background: "#F9F7F4",
          width: "100vw",
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          color: "#2C4A5E",
        }}
      >
        <GridLoader color="#4A7C9B" loading={true} size={18} />
        <p style={{ fontWeight: 600, fontSize: "0.95rem", margin: 0 }}>
          Verifying Aurelia Civic Care session...
        </p>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        loggedIn,
        isLoading,
        userDetail,
        setUserDetail,
        getLoggedIn,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContextProvider;
