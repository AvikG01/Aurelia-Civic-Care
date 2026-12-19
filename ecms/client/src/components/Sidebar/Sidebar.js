import React from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { MdVerifiedUser } from "react-icons/md";

function Sidebar({
  routes = [],
  portalLabel = "Civic Care Portal",
  isOpen = false,
  isCollapsed = false,
  onClose,
}) {
  const location = useLocation();

  const isRouteActive = (layout, path) =>
    location.pathname.indexOf(layout + path) > -1;

  return (
    <aside
      className={`aurelia-sidebar ${isOpen ? "is-open" : ""} ${
        isCollapsed ? "is-collapsed" : ""
      }`.trim()}
      aria-label="Primary Sidebar Navigation"
    >
      <Link
        to="/"
        className="aurelia-sidebar-brand"
        onClick={onClose}
        title="Aurelia Civic Care Home"
      >
        <div className="aurelia-brand-mark" aria-hidden="true">
          A
        </div>
        <div className="aurelia-brand-text">
          <div className="aurelia-brand-title">Aurelia Civic Care</div>
          <div className="aurelia-brand-subtitle">{portalLabel}</div>
        </div>
      </Link>

      <ul className="aurelia-sidebar-nav">
        {routes.map((prop, key) => {
          const fullPath = prop.layout + prop.path;
          const active = isRouteActive(prop.layout, prop.path);
          return (
            <li key={key}>
              <NavLink
                to={fullPath}
                title={prop.name}
                aria-label={prop.name}
                className={`aurelia-sidebar-link ${active ? "active" : ""}`}
                onClick={onClose}
              >
                {prop.icon_comp ? (
                  <span aria-hidden="true" style={{ flexShrink: 0 }}>
                    {prop.icon_comp}
                  </span>
                ) : null}
                <span className="aurelia-sidebar-label">{prop.name}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>

      <div className="aurelia-sidebar-footer">
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
          <MdVerifiedUser size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span className="aurelia-sidebar-footer-text">UNESCO-Aligned</span>
        </div>
        <div
          className="aurelia-sidebar-footer-text"
          style={{ opacity: 0.85, marginTop: "2px" }}
        >
          UN SDG 3 &amp; SDG 10 Resilience
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
