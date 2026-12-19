import React, { useState, useEffect } from "react";
import { Route, Switch, Redirect, useLocation } from "react-router-dom";
import BackdropShell from "components/layout/BackdropShell";
import Sidebar from "components/Sidebar/Sidebar";
import DemoNavbar from "components/Navbars/DemoNavbar";
import Footer from "components/Footer/Footer";

export default function PortalLayout({
  routes,
  portalLabel = "Civic Care Portal",
  roleBadge,
  defaultPath = "/dashboard",
  ...props
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const baseLayout = routes[0]?.layout || "";

  return (
    <BackdropShell
      image="/assets/images/bg-dashboard.jpg"
      overlay="warm-neutral"
    >
      <div className="aurelia-portal-wrapper">
        <div
          className={`aurelia-sidebar-backdrop ${sidebarOpen ? "is-open" : ""}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        <Sidebar
          {...props}
          routes={routes}
          portalLabel={portalLabel}
          isOpen={sidebarOpen}
          isCollapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="aurelia-main-panel">
          <DemoNavbar
            props={props}
            routes={routes}
            roleBadge={roleBadge}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          />

          <main className="aurelia-content-area">
            <Switch>
              {routes.map((prop, key) => (
                <Route
                  path={prop.layout + prop.path}
                  component={prop.component}
                  key={key}
                />
              ))}
              {baseLayout && (
                <Redirect from={baseLayout} to={baseLayout + defaultPath} />
              )}
            </Switch>
          </main>

          <Footer fluid />
        </div>
      </div>
    </BackdropShell>
  );
}
