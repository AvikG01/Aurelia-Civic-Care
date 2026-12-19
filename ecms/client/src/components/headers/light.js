import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "contexts/AuthContext";
import SeniorAccessibilityBar from "components/accessibility/SeniorAccessibilityBar";

export default function LightHeader({ links }) {
  const { loggedIn, userDetail } = useAuth();
  const dashboardPath =
    loggedIn && userDetail?.role ? `/${userDetail.role}/dashboard` : "/login";

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "1rem",
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "1.1rem 1.5rem",
      }}
    >
      <Link
        to="/"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.75rem",
          textDecoration: "none",
          color: "#2C4A5E",
        }}
      >
        <div className="aurelia-brand-mark" aria-hidden="true">
          A
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: "1.15rem", lineHeight: 1.15 }}>
            Aurelia Civic Care
          </div>
          <div style={{ fontSize: "0.75rem", color: "#52606D", fontWeight: 600 }}>
            UNESCO-Aligned Senior Care (UN SDG 3 &amp; 10)
          </div>
        </div>
      </Link>

      <nav
        aria-label="Public navigation"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        {links || (
          <>
            <a
              href="#home"
              style={{ color: "#2C4A5E", fontWeight: 600, textDecoration: "none" }}
            >
              Home
            </a>
            <a
              href="#services"
              style={{ color: "#2C4A5E", fontWeight: 600, textDecoration: "none" }}
            >
              Care Services
            </a>
            <a
              href="#about"
              style={{ color: "#2C4A5E", fontWeight: 600, textDecoration: "none" }}
            >
              Leadership
            </a>
            <a
              href="#contact"
              style={{ color: "#2C4A5E", fontWeight: 600, textDecoration: "none" }}
            >
              Contact
            </a>
          </>
        )}

        <SeniorAccessibilityBar />

        <Link
          to={dashboardPath}
          className="btn btn-primary btn-round"
          style={{ padding: "0.5rem 1.25rem" }}
        >
          {loggedIn && userDetail?.role ? "Open Portal" : "Sign In"}
        </Link>
      </nav>
    </header>
  );
}
