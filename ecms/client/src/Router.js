import React from "react";
import { BrowserRouter, Route, Switch, Redirect } from "react-router-dom";
import { useAuth, getDashboardPathForRole } from "./contexts/AuthContext";

import AdminLayout from "layouts/Admin.js";
import ClientLayout from "layouts/Client";
import CaregiverLayout from "layouts/Caregiver";
import Homepage from "views/Homepage.js";
import LoginPage from "views/auth/Login";

function ProtectedRoleRoute({ allowedRole, component: Component, ...rest }) {
  const { loggedIn, userDetail } = useAuth();
  const isAuthenticated = Boolean(loggedIn && userDetail?._id && userDetail?.role);

  return (
    <Route
      {...rest}
      render={(routeProps) => {
        if (!isAuthenticated) {
          return (
            <Redirect
              to={{
                pathname: "/login",
                state: { from: routeProps.location },
              }}
            />
          );
        }

        if (userDetail.role !== allowedRole) {
          return <Redirect to={getDashboardPathForRole(userDetail.role)} />;
        }

        return <Component {...routeProps} />;
      }}
    />
  );
}

function PublicOnlyRoute({ component: Component, ...rest }) {
  const { loggedIn, userDetail } = useAuth();
  const isAuthenticated = Boolean(loggedIn && userDetail?._id && userDetail?.role);

  return (
    <Route
      {...rest}
      render={(routeProps) =>
        isAuthenticated ? (
          <Redirect to={getDashboardPathForRole(userDetail.role)} />
        ) : (
          <Component {...routeProps} />
        )
      }
    />
  );
}

function RouterComp() {
  const { loggedIn, userDetail } = useAuth();
  const isAuthenticated = Boolean(loggedIn && userDetail?._id && userDetail?.role);

  return (
    <BrowserRouter>
      <Switch>
        {/* Public landing page */}
        <Route exact path="/" component={Homepage} />

        {/* Auth route (redirects authenticated users to their role dashboard) */}
        <PublicOnlyRoute path="/login" component={LoginPage} />

        {/* Strictly isolated role-based portals */}
        <ProtectedRoleRoute
          path="/admin"
          allowedRole="admin"
          component={AdminLayout}
        />
        <ProtectedRoleRoute
          path="/caregiver"
          allowedRole="caregiver"
          component={CaregiverLayout}
        />
        <ProtectedRoleRoute
          path="/client"
          allowedRole="client"
          component={ClientLayout}
        />

        {/* Fallback */}
        <Redirect
          to={isAuthenticated ? getDashboardPathForRole(userDetail.role) : "/"}
        />
      </Switch>
    </BrowserRouter>
  );
}

export default RouterComp;
