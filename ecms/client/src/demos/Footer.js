import React from "react";

export default function PublicFooter() {
  return (
    <footer
      id="contact"
      style={{
        background: "rgba(44, 74, 94, 0.94)",
        color: "#F9F7F4",
        padding: "2.5rem 1.5rem",
        marginTop: "2rem",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "2rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.75rem" }}>
            <div className="aurelia-brand-mark" aria-hidden="true">
              A
            </div>
            <strong style={{ fontSize: "1.1rem" }}>Aurelia Civic Care</strong>
          </div>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#E8F1F5", lineHeight: 1.6 }}>
            A UNESCO-Aligned Civic Senior Care &amp; Social Resilience Platform
            advancing UN SDG 3 &amp; SDG 10.
          </p>
        </div>

        <div>
          <h4 style={{ margin: "0 0 0.75rem", fontSize: "0.95rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Navigation
          </h4>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem" }}>
            <li>
              <a href="#home" style={{ color: "#E8F1F5", textDecoration: "none" }}>
                Home
              </a>
            </li>
            <li>
              <a href="#services" style={{ color: "#E8F1F5", textDecoration: "none" }}>
                Care Services
              </a>
            </li>
            <li>
              <a href="#about" style={{ color: "#E8F1F5", textDecoration: "none" }}>
                Leadership
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 style={{ margin: "0 0 0.75rem", fontSize: "0.95rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Civic Support Desk
          </h4>
          <p style={{ margin: "0 0 0.4rem", fontSize: "0.9rem", color: "#E8F1F5" }}>
            +1 (234) 567-8901
          </p>
          <a
            href="mailto:support@aureliaciviccare.org"
            style={{ color: "#EDF4F1", fontWeight: 600 }}
          >
            support@aureliaciviccare.org
          </a>
        </div>
      </div>

      <div
        style={{
          maxWidth: "1200px",
          margin: "2rem auto 0",
          paddingTop: "1.25rem",
          borderTop: "1px solid rgba(255, 255, 255, 0.16)",
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.75rem",
          fontSize: "0.85rem",
          color: "#E8F1F5",
        }}
      >
        <span>&copy; {new Date().getFullYear()} Aurelia Civic Care.</span>
        <span>UN SDG 3 (Health &amp; Well-Being) &bull; UN SDG 10 (Reduced Inequalities)</span>
      </div>
    </footer>
  );
}
